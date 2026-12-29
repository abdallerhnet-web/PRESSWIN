import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "@/app/auth/actions";
import { PageShell } from "@/components/page-shell";
import { ButtonLink, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getT } from "@/lib/i18n/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("Dashboard") };
}
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  // proxy.ts already redirects; this check keeps the page safe without it.
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login?next=/dashboard");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, x_username")
    .eq("id", auth.user.id)
    .maybeSingle<{ display_name: string; x_username: string | null }>();

  const organizer = await supabase.from("organizers").select("id").eq("user_id", auth.user.id)
    .maybeSingle<{ id: string }>();
  const mine = organizer.data
    ? await supabase.from("giveaways").select("id, title, entries(count)").eq("organizer_id", organizer.data.id)
        .order("created_at", { ascending: false })
        .returns<{ id: string; title: string; entries: { count: number }[] }[]>()
    : null;
  const failed = Boolean(organizer.error || mine?.error);
  // Row Level Security also lets organizers read entries to their campaigns, so filter to this user.
  const joined = await supabase.from("entries").select("id, giveaways(id, title)").eq("user_id", auth.user.id)
    .order("created_at", { ascending: false }).limit(50)
    .returns<{ id: string; giveaways: { id: string; title: string } | null }[]>();

  const t = await getT();

  return (
    <PageShell title={t("Dashboard")} intro={t("Campaigns you joined and campaigns you created.")}>
      <Card className="max-w-md">
        {profile ? (
          <>
            <h2 dir="auto" className="text-lg font-semibold">{profile.display_name}</h2>
            {profile.x_username ? (
              <p className="text-sm text-muted"><bdi dir="ltr">@{profile.x_username}</bdi></p>
            ) : (
              <p role="alert" className="text-sm">{t("No X account is linked. Log out, then continue with X.")}</p>
            )}
          </>
        ) : (
          <p role="alert" className="text-sm">{t("Your profile could not be loaded. Try again shortly.")}</p>
        )}
        <form action={logout} className="mt-6">
          <button type="submit" className={buttonVariants({ variant: "outline" })}>{t("Log out")}</button>
        </form>
      </Card>

      <section className="mt-10 max-w-md">
        <h2 className="text-lg font-semibold">{t("Campaigns you joined")}</h2>
        {joined.error ? (
          <p role="alert" className="mt-3 text-sm">{t("Your entries could not be loaded. Try again shortly.")}</p>
        ) : !joined.data.length ? (
          <p className="mt-3 text-sm text-muted">{t("You have not joined any yet.")}</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {joined.data.map((entry) => entry.giveaways && (
              <li key={entry.id}>
                <Link href={`/giveaway/${entry.giveaways.id}`}>
                  <Card className="break-words hover:border-accent/50">
                    <p dir="auto" className="font-semibold">{entry.giveaways.title}</p>
                    <p className="text-sm text-muted">{t("View result and entry ID")}</p>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <ButtonLink href="/explore" variant="outline" className="mt-4">{t("Find campaigns")}</ButtonLink>
      </section>

      <section className="mt-10 max-w-md">
        <h2 className="text-lg font-semibold">{t("Campaigns you created")}</h2>
        {failed ? (
          <p role="alert" className="mt-3 text-sm">{t("Your campaigns could not be loaded. Try again shortly.")}</p>
        ) : !mine?.data?.length ? (
          <p className="mt-3 text-sm text-muted">{t("You have not published any yet.")}</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {mine.data.map((g) => (
              <li key={g.id}>
                <Link href={`/dashboard/${g.id}`}>
                  <Card className="break-words hover:border-accent/50">
                    <p dir="auto" className="font-semibold">{g.title}</p>
                    <p className="text-sm text-muted">{t("Entries: {n}", { n: g.entries[0]?.count ?? 0 })}</p>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <ButtonLink href="/create" className="mt-4">{t("Create a reward campaign")}</ButtonLink>
      </section>
    </PageShell>
  );
}
