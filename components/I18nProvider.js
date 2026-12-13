"use client";

import { createContext, useContext } from "react";
import { fmt } from "@/lib/i18n";

const Ctx = createContext(null);

export function I18nProvider({ locale, dict, children }) {
  return <Ctx.Provider value={{ locale, t: dict }}>{children}</Ctx.Provider>;
}

/** Returns { t, locale, f } where f(str, vars) interpolates {placeholders}. */
export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n must be used inside <I18nProvider>");
  return { ...v, f: fmt };
}
