import { cookies } from "next/headers";
import { LANGUAGE_COOKIE, toLocale, translate, type Locale, type Msg, type Vars } from "@/lib/i18n";

export async function getLocale(): Promise<Locale> {
  return toLocale((await cookies()).get(LANGUAGE_COOKIE)?.value);
}

export async function getT() {
  const locale = await getLocale();
  return (message: Msg, vars?: Vars) => translate(locale, message, vars);
}
