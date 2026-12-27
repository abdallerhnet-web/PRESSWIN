import type { Metadata } from "next";
import { enterGiveaway } from "@/app/giveaway/[id]/actions";
import { advanceDrawAction, lockPrizeAction, refundPrizeAction } from "@/app/giveaway/[id]/chain-actions";
import { ChainStep } from "@/components/chain-step";
import { ClaimPrize } from "@/components/claim-prize";
import { EmptyState } from "@/components/empty-state";
import { LocalTime } from "@/components/local-time";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { ButtonLink, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { refundableAfter } from "@presswin/stellar/refund";
import { isWinner } from "@/lib/chain/campaign";
import { chain, PRIZE_LABEL } from "@/lib/chain/config";
import { OPERATOR_LIMIT } from "@/lib/disclosure";
import { isAcceptingEntries } from "@/lib/giveaway-input";
import { getGiveaway, type ListedGiveaway } from "@/lib/giveaways";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Giveaway" };
/** Stellar transactions started here take several seconds. */
export const maxDuration = 60;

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
  if (!supabase || !user) return { who: "anonymous" as const, entryId: null };

  const mine = await supabase.from("organizers").select("id").eq("user_id", user.id).maybeSingle<{ id: string }>();
  if (mine.data?.id === giveaway.organizerId) return { who: "owner" as const, entryId: null };

  const entry = await supabase.from("entries").select("id")
    .eq("giveaway_id", giveaway.id).eq("user_id", user.id).maybeSingle();
  return entry.data
    ? { who: "entered" as const, entryId: entry.data.id as string }
    : { who: "visitor" as const, entryId: null };
}

async function hasWon(giveawayId: string) {
  const c = chain();
  const user = (await (await createSupabaseServerClient())?.auth.getUser())?.data.user;
  return Boolean(c && user && (await isWinner(c, giveawayId, user.id)));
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

  const { who, entryId } = await viewer(giveaway);
  const funded = giveaway.campaignId !== null;
  const enterable = funded || giveaway.legacy;
  const open = enterable && isAcceptingEntries(giveaway);
  const closed = Date.now() >= Date.parse(giveaway.closesAt);
  const drawn = giveaway.status === "drawn" || giveaway.status === "completed";
  // What the contract says, for the deadlines that decide claims and refunds.
  const c = chain();
  const onChain = c && giveaway.campaignId && closed ? await c.stellar.get(giveaway.campaignId).catch(() => null) : null;
  const after = onChain ? refundableAfter(onChain) : null;
  const now = Date.now() / 1000;
  const refundable = after !== null && now > after;
  const returned = onChain?.status === "Refunded";
  const claimExpired = onChain?.status === "Finalized" && refundable;
  const winner = drawn && who === "entered" && (await hasWon(giveaway.id));
  const error = enter && Object.hasOwn(ERRORS, enter) ? ERRORS[enter] : null;

  return (
    <PageShell title={giveaway.title} intro={`By ${giveaway.organizerName}`}>
      <Card className="max-w-lg break-words">
        <Badge>{open ? "Open" : returned ? "Reward returned" : drawn ? "Drawn" : closed ? "Closed" : "Awaiting funds"}</Badge>
        <dl className="mt-4 space-y-4 text-sm">
          <div>
            <dt className="text-muted">PRESSWIN-funded testnet demo reward, locked on Stellar</dt>
            <dd className="mt-1 text-base font-semibold">{returned ? "Returned to PRESSWIN" : funded ? PRIZE_LABEL : "Nothing"}</dd>
          </div>
          <div>
            <dt className="text-muted">Organizer&apos;s advertised reward ({giveaway.prizeType}): not deposited, not verified</dt>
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
            <>
              <ButtonLink href={`/dashboard/${giveaway.id}`} variant="outline">View participants</ButtonLink>
              {!funded && (!closed || giveaway.legacy) && (
                <ChainStep action={lockPrizeAction} giveawayId={giveaway.id} label={`Lock ${PRIZE_LABEL}`} hint={giveaway.legacy ? "Adds a PRESSWIN test reward so this giveaway can be drawn." : "Entries open once the prize is locked. PRESSWIN's test wallet funds it."} />
              )}
              {funded && closed && !drawn && !returned && !(refundable && onChain?.status === "Funded") && (
                <ChainStep
                  action={advanceDrawAction}
                  giveawayId={giveaway.id}
                  label={giveaway.status === "frozen" ? "Draw the winner" : "Freeze entries"}
                  hint={giveaway.status === "frozen" ? "Wait two minutes after freezing." : "Closes the entry list and picks a future random number."}
                />
              )}
              {refundable && (
                <ChainStep action={refundPrizeAction} giveawayId={giveaway.id} label="Return the reward" hint="The deadline has passed. It goes back to PRESSWIN's recovery wallet." />
              )}
            </>
          ) : winner && giveaway.status === "drawn" && !claimExpired && !returned ? (
            <ClaimPrize giveawayId={giveaway.id} prize={PRIZE_LABEL} />
          ) : who === "entered" ? (
            <p role="status" className="font-semibold text-accent">
              {winner ? (giveaway.status === "completed" ? "You won and claimed the prize." : "The claim window has closed.") : drawn ? "The draw is over. You did not win." : "You are entered."}
            </p>
          ) : !enterable ? (
            <p className="text-sm text-muted">Entries open once the prize is locked.</p>
          ) : !open ? (
            <p className="text-sm text-muted">Entries are closed.</p>
          ) : who === "anonymous" ? (
            <ButtonLink href={`/login?next=/giveaway/${giveaway.id}`}>Log in with X to enter</ButtonLink>
          ) : (
            <form action={enterGiveaway}>
              <input type="hidden" name="giveawayId" value={giveaway.id} />
              <button type="submit" className={buttonVariants()}>Enter giveaway</button>
              <p className="mt-3 text-xs text-muted">No wallet needed. The organizer will see your X name, handle and picture.</p>
            </form>
          )}
        </div>
        {entryId && (
          <p className="mt-4 text-sm">
            <span className="text-muted">Your entry ID. Save it to check you are in the draw:</span>
            <span className="mt-1 block select-all break-all font-mono" data-testid="entry-id">{entryId}</span>
          </p>
        )}
        {!funded && giveaway.legacy && (
          <p className="mt-6 text-sm">Published before PRESSWIN locked rewards. Nothing is held for this giveaway.</p>
        )}
        {funded && giveaway.legacy && (
          <p className="mt-6 text-sm">The demo reward was locked after entries had opened.</p>
        )}
        {funded && (
          <p className="mt-6 text-sm">
            <a className="underline" href={`/giveaway/${giveaway.id}/proof`}>Proof and verification</a>
          </p>
        )}
        <p className="mt-6 text-xs text-muted">
          Testnet demonstration. The reward is fixed at 10 test XLM, has no real value and is funded by PRESSWIN, not the organizer.
          {` ${OPERATOR_LIMIT}`}
        </p>
      </Card>
    </PageShell>
  );
}
