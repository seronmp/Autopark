"use client";

import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";
import type { Language } from "@/lib/login-language";

export default function LoginForm({ callbackUrl, lang }: { callbackUrl: string; lang: Language }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<"credentials" | "unavailable" | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await signIn("credentials", { email, password, callbackUrl, redirect: false });
      if (result?.error) {
        setError("credentials");
        return;
      }
      window.location.assign(result?.url || callbackUrl);
    } catch {
      setError("unavailable");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-medium text-slate-700">
          E-Mail
          <input
            required
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          {lang === "de" ? "Passwort" : "Password"}
          <input
            required
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700"
          />
        </label>
        {error && <p role="alert" className="text-sm text-rose-700">
          {error === "credentials"
            ? (lang === "de" ? "E-Mail-Adresse oder Passwort ist falsch." : "Indirizzo email o password errati.")
            : (lang === "de" ? "Anmeldung derzeit nicht möglich. Bitte erneut versuchen." : "Accesso non disponibile. Riprova più tardi.")}
        </p>}
        <button disabled={loading} className="w-full rounded-md bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60">
          {loading ? (lang === "de" ? "Anmeldung läuft…" : "Accesso in corso…") : (lang === "de" ? "Mit E-Mail anmelden" : "Accedi con email")}
        </button>
      </form>
      <div className="relative py-1 text-center text-xs text-slate-400">
        <span className="bg-white px-2">{lang === "de" ? "oder Outlook verbinden" : "oppure collega Outlook"}</span>
      </div>
      <button onClick={() => void signIn("azure-ad", { callbackUrl })} className="w-full rounded-md border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
        {lang === "de" ? "Mit Microsoft anmelden" : "Accedi con Microsoft"}
      </button>
    </div>
  );
}