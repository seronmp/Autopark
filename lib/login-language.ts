import { basePath, withBasePath } from "@/lib/base-path";

export type Language = "de" | "it";

export function loginCallback(callbackUrl?: string) {
  if (!callbackUrl || callbackUrl.includes("\\")) {
    return withBasePath("/de/reservations");
  }

  if (callbackUrl.startsWith(`${basePath}/`)) {
    return callbackUrl;
  }

  if (/^\/(de|it)(?:\/|\?|#|$)/.test(callbackUrl)) {
    return withBasePath(callbackUrl);
  }

  return withBasePath("/de/reservations");
}

export function loginLanguage(callbackUrl?: string): Language {
  const callback = loginCallback(callbackUrl);
  return /^it(?:\/|\?|#|$)/.test(callback.slice(`${basePath}/`.length)) ? "it" : "de";
}

export function localizedLoginCallback(callbackUrl: string, lang: Language) {
  const prefix = `${basePath}/`;
  const path = callbackUrl.slice(prefix.length);
  if (/^(de|it)(?:\/|\?|#|$)/.test(path)) {
    return `${prefix}${lang}${path.slice(2)}`;
  }
  return withBasePath(`/${lang}/reservations`);
}
