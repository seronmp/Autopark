import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { after, before, test } from "node:test";

let server;
let origin;
let output = "";

before(async () => {
  const listener = createServer();
  await new Promise((resolve, reject) => {
    listener.once("error", reject);
    listener.listen(0, "127.0.0.1", resolve);
  });
  const { port } = listener.address();
  await new Promise((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()));

  origin = `http://localhost:${port}`;
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
    env: {
      ...process.env,
      NEXTAUTH_URL: `${origin}/autopark/api/auth`,
      NEXTAUTH_SECRET: "base-path-test-secret",
      ADMIN_EMAIL: "admin@example.test",
      ADMIN_PASSWORD: "base-path-test-password",
      CALENDAR_FEED_TOKEN: "base-path-test-feed-token",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout.on("data", (chunk) => { output += chunk; });
  server.stderr.on("data", (chunk) => { output += chunk; });

  for (let attempt = 0; attempt < 100; attempt++) {
    if (server.exitCode !== null) throw new Error(`Server exited: ${output}`);
    try {
      await fetch(`${origin}/autopark/login`);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  throw new Error(`Server did not start: ${output}`);
});

after(() => {
  server?.kill("SIGTERM");
});

test("root and protected routes retain the base path", async () => {
  const root = await fetch(`${origin}/autopark`, { redirect: "manual" });
  assert.equal(root.status, 307);
  assert.equal(root.headers.get("location"), "/autopark/de");

  const protectedPage = await fetch(`${origin}/autopark/de/reservations?tab=reports`, {
    redirect: "manual",
    headers: { host: "www.seron-app.com" },
  });
  assert.equal(protectedPage.status, 307);
  const login = new URL(protectedPage.headers.get("location"), origin);
  assert.equal(login.pathname, "/autopark/login");
  assert.equal(login.searchParams.get("callbackUrl"), "/autopark/de/reservations?tab=reports");
});

test("login page serves prefixed links and static assets", async () => {
  const response = await fetch(`${origin}/autopark/login`);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /href="\/autopark\/login"/);
  const script = html.match(/src="(\/autopark\/_next\/static\/[^"]+\.js)"/);
  assert.ok(script);
  assert.equal((await fetch(new URL(script[1], origin))).status, 200);
});

test("login page and navigation follow the requested language", async () => {
  for (const [lang, labels] of [
    ["de", ["Admin-Anmeldung", "Mit E-Mail anmelden", "Funktionstour", "Neue Fahrt", "Outlook-Kalender"]],
    ["it", ["Accesso amministratore", "Accedi con email", "Tour delle funzioni", "Nuovo viaggio", "Calendario Outlook"]],
  ]) {
    const url = new URL(`${origin}/autopark/login`);
    url.searchParams.set("callbackUrl", `/autopark/${lang}/reservations?tab=reports`);
    const response = await fetch(url);
    assert.equal(response.status, 200);
    const html = await response.text();
    for (const label of labels) assert.ok(html.includes(label), `Missing ${label}`);

    const otherLang = lang === "de" ? "it" : "de";
    const selector = html.match(new RegExp(`<a\\b([^>]*)>${otherLang.toUpperCase()}</a>`));
    assert.ok(selector);
    const href = selector[1].match(/href="([^"]+)"/);
    assert.ok(href);
    const nextLogin = new URL(href[1].replaceAll("&amp;", "&"), origin);
    assert.equal(nextLogin.pathname, "/autopark/login");
    assert.equal(nextLogin.searchParams.get("callbackUrl"), `/autopark/${otherLang}/reservations?tab=reports`);
  }
});

test("login defaults to German and rejects an external callback", async () => {
  const url = new URL(`${origin}/autopark/login`);
  url.searchParams.set("callbackUrl", "https://example.test/it");
  const html = await (await fetch(url)).text();
  assert.ok(html.includes("Admin-Anmeldung"));
  const italian = html.match(/<a\b([^>]*)>IT<\/a>/);
  assert.ok(italian);
  const href = italian[1].match(/href="([^"]+)"/);
  assert.ok(href);
  const nextLogin = new URL(href[1].replaceAll("&amp;", "&"), origin);
  assert.equal(nextLogin.searchParams.get("callbackUrl"), "/autopark/it/reservations");
});

test("Italian login keeps the requested page after authentication", async () => {
  const csrfResponse = await fetch(`${origin}/autopark/api/auth/csrf`);
  const { csrfToken } = await csrfResponse.json();
  const cookie = csrfResponse.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
  const response = await fetch(`${origin}/autopark/api/auth/callback/credentials`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", cookie },
    body: new URLSearchParams({
      csrfToken,
      email: "admin@example.test",
      password: "base-path-test-password",
      callbackUrl: "/autopark/it/reservations?tab=reports",
      json: "true",
    }),
    redirect: "manual",
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).url, `${origin}/autopark/it/reservations?tab=reports`);
});

test("authentication and calendar feed URLs use the base path", async () => {
  const providers = await (await fetch(`${origin}/autopark/api/auth/providers`)).json();
  assert.equal(providers["azure-ad"].callbackUrl, `${origin}/autopark/api/auth/callback/azure-ad`);

  const csrfResponse = await fetch(`${origin}/autopark/api/auth/csrf`);
  const { csrfToken } = await csrfResponse.json();
  const csrfCookie = csrfResponse.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ");
  const response = await fetch(`${origin}/autopark/api/auth/callback/credentials`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", cookie: csrfCookie },
    body: new URLSearchParams({
      csrfToken,
      email: "admin@example.test",
      password: "base-path-test-password",
      callbackUrl: "/autopark/de/reservations",
      json: "true",
    }),
    redirect: "manual",
  });
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.url, `${origin}/autopark/de/reservations`);
  const sessionCookie = response.headers.getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .find((cookie) => cookie.startsWith("next-auth.session-token="));
  assert.ok(sessionCookie);

  const protectedPage = await fetch(`${origin}/autopark/de/reservations`, {
    headers: { cookie: sessionCookie },
    redirect: "manual",
  });
  assert.equal(protectedPage.status, 200);

  const feed = await fetch(`${origin}/autopark/api/calendar/feed-url`, {
    headers: { cookie: sessionCookie },
  });
  assert.equal(feed.status, 200);
  const feedUrl = new URL((await feed.json()).url);
  assert.equal(feedUrl.pathname, "/autopark/api/calendar/feed");
  assert.equal(feedUrl.searchParams.get("token"), "base-path-test-feed-token");
});
