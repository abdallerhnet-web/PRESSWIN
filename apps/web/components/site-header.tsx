import { BRAND } from "@presswin/shared";
import Link from "next/link";
import { cookies } from "next/headers";
import { LanguageSelect } from "@/components/language-select";
import { getT } from "@/lib/i18n/server";
import { readSupabaseEnv } from "@/lib/supabase/env";

/** Cosmetic only: pages and the database check the session themselves. */
async function looksSignedIn(): Promise<boolean> {
  if (!readSupabaseEnv()) return false;
  return (await cookies()).getAll().some((c) => /^sb-.+-auth-token(\.\d+)?$/.test(c.name));
}

export async function SiteHeader() {
  const signedIn = await looksSignedIn();
  const t = await getT();
  return (
    <header className="bg-background">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-end gap-2 px-4 py-3">
        <Link href="/" className="me-auto flex min-h-11 items-center gap-2 text-sm font-semibold tracking-[0.1em]">
          <span aria-hidden className="size-2.5 rounded-full bg-muted" />
          {BRAND.name}
        </Link>
        <LanguageSelect />
        <nav aria-label={t("Main")} className="flex items-center gap-2 text-sm">
          <Link href={signedIn ? "/dashboard" : "/login"} className="flex min-h-11 items-center whitespace-nowrap px-1">
            {t(signedIn ? "Dashboard" : "Log in")}
          </Link>
          <Link href="/explore" className="flex min-h-11 items-center whitespace-nowrap rounded-full border border-border px-3 font-semibold">
            {t("Participate")}
          </Link>
        </nav>
      </div>
    </header>
  );
}
