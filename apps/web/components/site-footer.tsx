import { BRAND } from "@presswin/shared";

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto max-w-6xl px-5 py-8 text-sm text-muted">
        <p className="font-semibold text-foreground">{BRAND.name}</p>
        <p>{BRAND.tagline}</p>
        <p className="mt-2">In development. No live giveaways or real funds yet.</p>
      </div>
    </footer>
  );
}
