"use client";

import { Suspense, useEffect } from "react";
import AuthControl from "@/components/AuthControl";
import ProductTour from "@/components/ProductTour";
import { useWorkspaceLanguage } from "@/lib/use-workspace-language";

function Header({ lang }: { lang: "de" | "it" }) {
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
      <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700">
        {lang === "de" ? "Fuhrparkverwaltung" : "Pannello operatore"}
      </span>
      <div className="flex items-center gap-2 sm:gap-3">
        <ProductTour lang={lang} />
        <AuthControl lang={lang} />
      </div>
    </header>
  );
}

function LocalizedHeader() {
  const lang = useWorkspaceLanguage();

  return <Header lang={lang} />;
}

export default function WorkspaceHeader() {
  return <Suspense fallback={<Header lang="it" />}><LocalizedHeader /></Suspense>;
}