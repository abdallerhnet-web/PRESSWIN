import type { Locale } from "@/lib/i18n";

/** Each language is listed under its own name. */
export const LANGUAGES: readonly { code: Locale; name: string }[] = [
  { code: "en", name: "English" },
  { code: "ha", name: "Hausa" },
  { code: "pcm", name: "Naijá (Pidgin)" },
  { code: "fr", name: "Français" },
  { code: "zh-CN", name: "简体中文" },
  { code: "zh-TW", name: "繁體中文" },
  { code: "ar", name: "العربية" },
];
