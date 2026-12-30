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
    {/* Stays on top. On phones the name row scrolls away and only the links stay. */}
    <header className="glass sticky -top-14 z-20 border-b border-foreground/20 sm:top-0">
      <div className="mx-auto flex max-w-6xl flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="flex min-h-11 items-center gap-2 text-xl font-black uppercase italic tracking-tight">
            <span aria-hidden className="size-4 -rotate-12 bg-accent" />
            {BRAND.name}
          </Link>
          <LanguageSelect />
        </div>
        <nav aria-label={t("Main")} className="-mx-2 flex overflow-x-auto text-sm text-muted [scrollbar-width:none] sm:flex-wrap">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="press flex min-h-11 shrink-0 items-center rounded-md px-2 hover:text-foreground active:bg-foreground/10 sm:px-3">
              {t(link.label)}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
