import LoginForm from "@/components/LoginForm";
import Link from "next/link";
import { loginCallback, loginLanguage, localizedLoginCallback } from "@/lib/login-language";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { callbackUrl } = await searchParams;
  const safeCallbackUrl = loginCallback(callbackUrl);
  const lang = loginLanguage(safeCallbackUrl);

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 items-center justify-center px-4 py-12">
      <section className="w-full border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <div className="mb-5 flex justify-end gap-2" role="group" aria-label="Lingua / Sprache">
          {(["it", "de"] as const).map((code) => (
            <Link
              key={code}
              href={{ pathname: "/login", query: { callbackUrl: localizedLoginCallback(safeCallbackUrl, code) } }}
              hrefLang={code}
              aria-current={lang === code ? "true" : undefined}
              aria-label={code === "it" ? "Italiano" : "Deutsch"}
              className={`rounded-md border px-3 py-1.5 text-sm font-semibold ${lang === code ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 text-slate-700 hover:bg-slate-100"}`}
            >
              {code.toUpperCase()}
            </Link>
          ))}
        </div>
        <p className="text-xs font-semibold uppercase text-emerald-700">Autopark · {lang === "de" ? "Administration" : "Amministrazione"}</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-950">{lang === "de" ? "Admin-Anmeldung" : "Accesso amministratore"}</h1>
        <p className="mb-7 mt-1 text-sm text-slate-600">{lang === "de" ? "Melde dich an, um den Fuhrpark zu verwalten." : "Accedi per gestire la flotta."}</p>
        <LoginForm callbackUrl={safeCallbackUrl} lang={lang} />
      </section>
    </main>
  );
}