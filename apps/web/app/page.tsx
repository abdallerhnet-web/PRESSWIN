import Link from "next/link";
import { DrawSteps } from "@/components/draw-steps";
import { RewardBoard } from "@/components/reward-board";
import { RewardList } from "@/components/reward-list";
import { ButtonLink } from "@/components/ui/button";
import { getT } from "@/lib/i18n/server";

export default async function HomePage() {
  const t = await getT();
  const roles = [
    { who: t("Gamers and players"), what: t("Enter a prize draw with your X account."), href: "/explore", action: t("Find campaigns") },
    { who: t("Testers and reviewers"), what: t("Test an app and send your report. PRESSWIN pays approved work by hand."), href: "/testing", action: t("Testing opportunities") },
    { who: t("Vibecoders"), what: t("Ask PRESSWIN to run a campaign for your app."), href: "/request", action: t("Request a campaign") },
    { who: t("Gifters"), what: t("Funding a reward with your own money is not available yet."), href: null, action: t("Not available yet") },
  ];

  return (
    <div className="mx-auto max-w-3xl px-5">
      <section className="pt-10 sm:pt-16">
        <h1 className="font-display text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl">{t("See the reward before you do the work.")}</h1>
        <p className="mt-4 max-w-md leading-7 text-muted">{t("Every reward draw here has its test reward locked on Stellar before anyone can enter.")}</p>
        <div className="mt-8">
          <RewardBoard />
        </div>
      </section>

      <section className="py-14" aria-labelledby="roles">
        <h2 id="roles" className="font-display text-3xl font-bold tracking-tight">{t("What you can do today")}</h2>
        <ul className="mt-5 border-t border-border">
          {roles.map((role) => (
            <li key={role.who} className="border-b border-border py-5">
              <h3 className="font-display text-xl font-semibold">{role.who}</h3>
              <p className="mt-1 text-sm leading-6 text-muted">{role.what}</p>
              {role.href ? (
                <Link href={role.href} className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-accent underline">{role.action}</Link>
              ) : (
                <p className="mt-2 text-sm font-semibold">{role.action}</p>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="pb-14" aria-labelledby="draw">
        <h2 id="draw" className="font-display text-3xl font-bold tracking-tight">{t("How a draw works")}</h2>
        <div className="mt-6">
          <DrawSteps />
        </div>
        <ButtonLink href="/how-it-works" variant="outline" className="mt-6">{t("What you still have to trust")}</ButtonLink>
      </section>

      <RewardList />
    </div>
  );
}
