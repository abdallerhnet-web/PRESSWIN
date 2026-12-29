"use client";

import { useLocale, useT } from "@/components/i18n-provider";
import { LANGUAGE_COOKIE, toLocale } from "@/lib/i18n";
import { LANGUAGES } from "@/lib/languages";

/** Not a form on purpose: it is not part of any page's submission. */
export function LanguageSelect() {
  const locale = useLocale();
  const t = useT();
  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      <span aria-hidden>🌐</span>
      <select
        aria-label={t("Language")}
        data-testid="language"
        className="min-h-11 rounded-xl border border-muted/60 bg-background px-3 text-foreground"
        value={locale}
        onChange={(e) => {
          document.cookie = `${LANGUAGE_COOKIE}=${toLocale(e.target.value)}; path=/; max-age=31536000; samesite=lax`;
          window.location.reload();
        }}
      >
        {LANGUAGES.map((language) => (
          <option key={language.code} value={language.code} lang={language.code}>{language.name}</option>
        ))}
      </select>
    </label>
  );
}
