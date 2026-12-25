import { BRAND } from "@presswin/shared";
import Link from "next/link";

const LINKS = [
  { href: "/explore", label: "Explore" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/create", label: "Create" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/login", label: "Log in" },
] as const;

export function SiteHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="flex min-h-11 items-center gap-2 font-bold tracking-tight">
          <span aria-hidden className="size-3 rounded-full bg-accent" />
          {BRAND.name}
        </Link>
        <nav aria-label="Main" className="-mx-2 flex overflow-x-auto text-sm text-muted">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="flex min-h-11 shrink-0 items-center px-2 hover:text-foreground sm:px-3">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
