import type { Metadata } from "next";
import { enterGiveaway } from "@/app/giveaway/[id]/actions";
import { EmptyState } from "@/components/empty-state";
import { LocalTime } from "@/components/local-time";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { ButtonLink, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { isAcceptingEntries } from "@/lib/giveaway-input";
import { getGiveaway, type ListedGiveaway } from "@/lib/giveaways";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Giveaway" };

const ERRORS: Record<string, string> = {
  duplicate: "You have already entered.",
  closed: "This giveaway is not accepting entries.",
  own: "You cannot enter your own giveaway.",
  nox: "Log out, then continue with X to enter.",
  failed: "Your entry could not be saved. Try again.",
};

/** Who is looking: signed out, the organizer, a participant, or someone who could enter. */
async function viewer(giveaway: ListedGiveaway) {
  const supabase = await createSupabaseServerClient();
  const user = (await supabase?.auth.getUser())?.data.user;
  if (!supabase || !user) return "anonymous" as const;

  const mine = await supabase.from("organizers").select("id").eq("user_id", user.id).maybeSingle<{ id: string }>();
  if (mine.data?.id === giveaway.organizerId) return "owner" as const;

  const entry = await supabase.from("entries").select("id")
    .eq("giveaway_id", giveaway.id).eq("user_id", user.id).maybeSingle();
  return entry.data ? ("entered" as const) : ("visitor" as const);
}

export default async function GiveawayPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ enter?: string }>;
}) {
  const { id } = await params;
  const { enter } = await searchParams;
  const giveaway = await getGiveaway(id);

  if (!giveaway) {
    return (
      <PageShell title="Giveaway not available" intro="It may not exist, or it is not published.">
        <EmptyState
          title="Nothing to show"
          body="Check the link, or browse published giveaways."
          action={<ButtonLink href="/explore" variant="outline">Back to explore</ButtonLink>}
        />
      </PageShell>
    );
  }

  const who = await viewer(giveaway);
  const open = isAcceptingEntries(giveaway);
  const error = enter && Object.hasOwn(ERRORS, enter) ? ERRORS[enter] : null;

  return (
    <PageShell title={giveaway.title} intro={`By ${giveaway.organizerName}`}>
      <Card className="max-w-lg break-words">
        <Badge>{open ? "Open" : "Closed"}</Badge>
        <dl className="mt-4 space-y-4 text-sm">
          <div>
            <dt className="text-muted">Prize ({giveaway.prizeType})</dt>
            <dd className="mt-1 text-base font-semibold">{giveaway.prizeDescription}</dd>
          </div>
          <div>
            <dt className="text-muted">{open ? "Closes" : "Closed"}</dt>
            <dd className="mt-1"><LocalTime iso={giveaway.closesAt} /></dd>
          </div>
          {giveaway.description && (
            <div>
              <dt className="text-muted">Details</dt>
              <dd className="mt-1 whitespace-pre-line">{giveaway.description}</dd>
            </div>
          )}
        </dl>

        <div className="mt-6">
          {error && <p role="alert" className="mb-3 text-sm text-red-400">{error}</p>}
          {who === "owner" ? (
            <ButtonLink href={`/dashboard/${giveaway.id}`}>View participants</ButtonLink>
          ) : who === "entered" ? (
            <p role="status" className="font-semibold text-accent">You are entered.</p>
          ) : !open ? (
            <p className="text-sm text-muted">Entries are closed.</p>
          ) : who === "anonymous" ? (
            <ButtonLink href={`/login?next=/giveaway/${giveaway.id}`}>Log in with X to enter</ButtonLink>
          ) : (
            <form action={enterGiveaway}>
              <input type="hidden" name="giveawayId" value={giveaway.id} />
              <button type="submit" className={buttonVariants()}>Enter giveaway</button>
              <p className="mt-3 text-xs text-muted">The organizer will see your X name, handle and picture.</p>
            </form>
          )}
        </div>
        <p className="mt-6 text-xs text-muted">
          PRESSWIN does not hold this prize and cannot select a winner yet.
        </p>
      </Card>
    </PageShell>
  );
}
