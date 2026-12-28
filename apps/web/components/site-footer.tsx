import { BRAND } from "@presswin/shared";
import Link from "next/link";
import { DEFAULT_LANGUAGE } from "@/lib/languages";

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto max-w-6xl px-5 py-8 text-sm text-muted">
        <p className="font-semibold text-foreground">{BRAND.name}</p>
        <p>{BRAND.tagline}</p>
        <p className="mt-2">In development, on Stellar testnet. Prizes are test XLM with no real value.</p>
        <details className="mt-2">
          <summary className="flex min-h-11 cursor-pointer items-center">{`Language: ${DEFAULT_LANGUAGE.name}`}</summary>
          <p>More languages are planned. The site is not translated yet.</p>
        </details>
        <p className="mt-2 flex gap-4">
          <Link href="/terms" className="flex min-h-11 items-center underline">Terms</Link>
          <Link href="/privacy" className="flex min-h-11 items-center underline">Privacy</Link>
        </p>
      </div>
    </footer>
  );
}
