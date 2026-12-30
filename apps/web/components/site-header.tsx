import { BRAND } from "@presswin/shared";
import Link from "next/link";
import { cookies } from "next/headers";
import { LanguageSelect } from "@/components/language-select";
import { getT } from "@/lib/i18n/server";
import { readSupabaseEnv } from "@/lib/supabase/env";

const LINKS = [
  { href: "/explore", label: "Participate" },
  { href: "/testing", label: "Testing" },
  { href: "/request", label: "Create / Fund" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/login", label: "Log in" },
] as const;

/** Cosmetic only: pages and the database check the session themselves. */
async function looksSignedIn(): Promise<boolean> {
  if (!readSupabaseEnv()) return false;
  return (await cookies()).getAll().some((c) => /^sb-.+-auth-token(\.\d+)?$/.test(c.name));
}

export async function SiteHeader() {
  const signedIn = await looksSignedIn();
  const t = await getT();
  const links = LINKS.filter((link) => !(signedIn && link.href === "/login"));
  return (
    <header className="border-b-2 border-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="flex min-h-11 items-center gap-2 text-xl font-black uppercase italic tracking-tight">
            <span aria-hidden className="size-4 -rotate-12 bg-accent" />
            {BRAND.name}
          </Link>
          <LanguageSelect />
        </div>
        <nav aria-label={t("Main")} className="-mx-2 flex flex-wrap text-sm text-muted">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="flex min-h-11 shrink-0 items-center px-2 hover:text-foreground sm:px-3">
              {t(link.label)}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
