/** Interface translation. English is the message key and the default. Pure: safe on server and client. */
import { MESSAGES } from "./messages";

/** The order after "en" is the column order in messages.ts. */
export const LOCALES = ["en", "ha", "pcm", "fr", "zh-CN", "zh-TW", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export type Msg = keyof typeof MESSAGES;
export type Vars = Record<string, string | number>;

/** Must not look like a Supabase auth cookie (sb-...). */
export const LANGUAGE_COOKIE = "presswin_lang";

export function toLocale(value: unknown): Locale {
  return LOCALES.find((locale) => locale === value) ?? "en";
}

export function dirOf(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

/** Browser locale for dates. Undefined keeps the viewer's own English format. */
export function dateLocale(locale: Locale): string | undefined {
  if (locale === "en") return undefined;
  return { ha: "ha-NG", pcm: "en-NG", fr: "fr", "zh-CN": "zh-CN", "zh-TW": "zh-TW", ar: "ar" }[locale];
}

/** A message with no translation is shown as it is, never blank. */
export function translate(locale: Locale, message: Msg, vars?: Vars): string {
  const row = locale !== "en" && Object.hasOwn(MESSAGES, message) ? MESSAGES[message] : null;
  const text: string = row ? row[LOCALES.indexOf(locale) - 1]! : message;
  return text.replace(/\{(\w+)\}/g, (match, key: string) =>
    vars && Object.hasOwn(vars, key) ? String(vars[key]) : match,
  );
}
