import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LocalTime } from "@/components/local-time";
import { PageShell } from "@/components/page-shell";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { isUuid } from "@/lib/giveaway-input";
import { getT } from "@/lib/i18n/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("Participants") };
}
export const dynamic = "force-dynamic";

interface Participant {
  x_username: string | null;
  display_name: string;
  avatar_url: string | null;
  entered_at: string;
}

export default async function ParticipantsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const auth = await supabase?.auth.getUser();
  if (!supabase || !auth?.data.user) redirect("/login?next=/dashboard");
  if (!isUuid(id)) notFound();

  // Refuses everyone but the owner, so other people get "not found".
  const { data, error } = await supabase.rpc("list_participants", { p_giveaway_id: id });
  if (error?.code === "42501") notFound();
  const giveaway = await supabase.from("giveaways").select("title").eq("id", id).maybeSingle<{ title: string }>();
  const people = (data ?? []) as Participant[];

  const t = await getT();

  return (
    <PageShell title={t("Participants")} intro={giveaway.data?.title ?? t("Your campaign")}>
      <div className="max-w-md">
        <ButtonLink href={`/giveaway/${id}`} variant="outline">{t("View public page")}</ButtonLink>
        {error ? (
          <p role="alert" className="mt-6 text-sm">{t("Participants could not be loaded. Try again shortly.")}</p>
        ) : people.length === 0 ? (
          <p className="mt-6 text-sm text-muted">{t("No entries yet. Share the public page.")}</p>
        ) : (
          <>
            <p className="mt-6 text-sm text-muted">{t("Showing {n}", { n: people.length })}</p>
            <ul className="mt-3 flex flex-col gap-3">
              {people.map((p, i) => (
                <li key={p.x_username ?? i}>
                  <Card className="flex items-center gap-3 p-4">
                    {p.avatar_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.avatar_url} alt="" width={40} height={40} referrerPolicy="no-referrer" className="size-10 rounded-full" />
                    )}
                    <div className="min-w-0 break-words">
                      <p dir="auto" className="font-semibold">{p.display_name}</p>
                      {p.x_username && <p className="text-sm text-muted"><bdi dir="ltr">{`@${p.x_username}`}</bdi></p>}
                      <p className="text-xs text-muted"><LocalTime iso={p.entered_at} /></p>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </PageShell>
  );
}
