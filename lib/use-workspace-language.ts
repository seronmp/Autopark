"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { loginLanguage } from "@/lib/login-language";

export function useWorkspaceLanguage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return pathname === "/login"
    ? loginLanguage(searchParams.get("callbackUrl") ?? undefined)
    : pathname.split("/")[1] === "de" ? "de" : "it";
}
