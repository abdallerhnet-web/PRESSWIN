"use client";

import { createContext, useCallback, useContext, type ReactNode } from "react";
import { translate, type Locale, type Msg, type Vars } from "@/lib/i18n";

const LocaleContext = createContext<Locale>("en");

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

export function useT() {
  const locale = useLocale();
  return useCallback((message: Msg, vars?: Vars) => translate(locale, message, vars), [locale]);
}
