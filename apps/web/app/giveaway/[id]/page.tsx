import type { Metadata } from "next";
import { enterGiveaway } from "@/app/giveaway/[id]/actions";
import { advanceDrawAction, lockPrizeAction, refundPrizeAction } from "@/app/giveaway/[id]/chain-actions";
import { ChainStep } from "@/components/chain-step";
import { ClaimPrize } from "@/components/claim-prize";
import { Countdown } from "@/components/countdown";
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
import type { Msg } from "@/lib/i18n";
import { getT } from "@/lib/i18n/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("Campaign") };
}
/** Stellar transactions started here take several seconds. */
export const maxDuration = 60;

const ERRORS: Record<string, Msg> = {
  closed: "This campaign is not accepting entries.",
  own: "You cannot enter your own campaign.",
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
  const t = await getT();

  if (!giveaway) {
    return (
      <PageShell title={t("Campaign not available")} intro={t("It may not exist, or it is not published.")}>
        <EmptyState
          title={t("Nothing to show")}
          body={t("Check the link, or browse published campaigns.")}
          action={<ButtonLink href="/explore" variant="outline">{t("Back to explore")}</ButtonLink>}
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
  // Someone already in the list gets one line about it, in the status below, not an error as well.
  const duplicate = who === "entered" && enter === "duplicate";
  const error = enter && enter !== "duplicate" && Object.hasOwn(ERRORS, enter) ? ERRORS[enter] : null;

  return (
    <PageShell title={giveaway.title} intro={t("By {name}", { name: giveaway.organizerName })}>
      <Card className="max-w-lg break-words">
        <Badge>{t(open ? "Open" : returned ? "Reward returned" : drawn ? "Drawn" : closed ? "Closed" : "Awaiting funds")}</Badge>
        {enterable && giveaway.status === "open" && <Countdown closesAt={giveaway.closesAt} serverNow={Date.now()} />}
        <dl className="mt-3 space-y-3 text-sm">
          <div>
            <dt className="text-muted">{t(!funded || returned ? "Testnet demo reward" : giveaway.status === "completed" ? "PRESSWIN-funded testnet demo reward, paid to the winner" : "PRESSWIN-funded testnet demo reward, locked on Stellar")}</dt>
            <dd className="mt-1 text-base font-semibold">{t(returned ? "Returned to PRESSWIN" : funded ? PRIZE_LABEL : "No reward locked")}</dd>
          </div>
          <div>
            <dt className="text-muted">{t("Organizer's advertised reward: not deposited, not verified")}</dt>
            <dd dir="auto" className="mt-1 text-base font-semibold">{giveaway.prizeDescription}</dd>
          </div>
          <div>
            <dt className="text-muted">{t(open ? "Closes" : "Closed")}</dt>
            <dd className="mt-1"><LocalTime iso={giveaway.closesAt} /></dd>
          </div>
          {giveaway.description && (
            <div>
              <dt className="text-muted">{t("Details")}</dt>
              <dd dir="auto" className="mt-1 whitespace-pre-line">{giveaway.description}</dd>
            </div>
          )}
        </dl>

        <div className="mt-3">
          {error && <p role="alert" className="mb-3 text-sm text-foreground font-semibold">{t(error)}</p>}
          {who === "owner" ? (
            <>
              <ButtonLink href={`/dashboard/${giveaway.id}`} variant="outline">{t("View participants")}</ButtonLink>
              {!funded && !giveaway.legacy && giveaway.status === "open" && (
                <span lang="en" dir="ltr" className="ms-2">
                  <ButtonLink href={`/giveaway/${giveaway.id}/edit`} variant="outline">Edit campaign</ButtonLink>
                </span>
              )}
              {!funded && giveaway.status === "open" && (!closed || giveaway.legacy) && (
                <ChainStep action={lockPrizeAction} giveawayId={giveaway.id} label={t("Lock {prize}", { prize: t(PRIZE_LABEL) })} hint={t(giveaway.legacy ? "Adds a PRESSWIN test reward so this campaign can be drawn." : "Entries open once the prize is locked. PRESSWIN's test wallet funds it.")} />
              )}
              {funded && closed && !drawn && !returned && !(refundable && onChain?.status === "Funded") && (
                <ChainStep
                  action={advanceDrawAction}
                  giveawayId={giveaway.id}
                  label={t(giveaway.status === "frozen" ? "Draw the winner" : "Freeze entries")}
                  hint={t(giveaway.status === "frozen" ? "Wait two minutes after freezing." : "Closes the entry list and picks a future random number.")}
                />
              )}
              {refundable && (
                <ChainStep action={refundPrizeAction} giveawayId={giveaway.id} label={t("Return the reward")} hint={t("The deadline has passed. It goes back to PRESSWIN's recovery wallet.")} />
              )}
            </>
          ) : winner && giveaway.status === "drawn" && !claimExpired && !returned ? (
            <ClaimPrize giveawayId={giveaway.id} prize={PRIZE_LABEL} />
          ) : who === "entered" ? (
            <p role="status" className="font-semibold text-foreground">
              {t(winner ? (giveaway.status === "completed" ? "You won and claimed the prize." : "The claim window has closed.") : drawn ? "The draw is over. You did not win." : duplicate ? "You have already entered." : "You are entered.")}
              {closed && !drawn && funded && !returned && (
                <span className="mt-2 block text-sm font-normal text-muted">{t("Waiting for the organizer to freeze the list and draw the winner. If that never happens, the reward returns to PRESSWIN.")}</span>
              )}
            </p>
          ) : !enterable ? (
            <p className="text-sm text-muted">{t("Entries open once the prize is locked.")}</p>
          ) : !open ? (
            <p className="text-sm text-muted">{t("Entries are closed.")}</p>
          ) : who === "anonymous" ? (
            <ButtonLink href={`/login?next=/giveaway/${giveaway.id}`}>{t("Log in with X to enter")}</ButtonLink>
          ) : (
            <form action={enterGiveaway}>
              <input type="hidden" name="giveawayId" value={giveaway.id} />
              <button type="submit" className={buttonVariants()}>{t("Enter campaign")}</button>
              <p className="mt-3 text-sm text-muted">{t("No wallet needed. The organizer will see your X name, handle and picture.")}</p>
            </form>
          )}
        </div>
        {enterable && !drawn && !returned && (
          <div className="mt-3 text-sm">
            <h2 className="font-semibold">{t("How this campaign works")}</h2>
            <ol className="mt-2 list-decimal space-y-1 ps-6 text-muted">
              <li>{t("One entry per X account. No crypto wallet is needed to enter.")}</li>
              <li>{t("After closing, the organizer freezes the entry list and draws one winner using a public random number.")}</li>
              <li>{t("The winner claims within 7 days with their own Stellar wallet.")}</li>
              <li>{t("Anyone can check the result on the proof page after the draw.")}</li>
            </ol>
          </div>
        )}
        {entryId && (
          <p className="mt-3 text-sm">
            <span className="text-muted">{t("Your entry ID. Save it to check you are in the draw:")}</span>
            <span className="mt-1 block select-all break-all" data-testid="entry-id">{entryId}</span>
          </p>
        )}
        {!funded && giveaway.legacy && (
          <p className="mt-3 text-sm">{t("Published before PRESSWIN locked rewards. Nothing is held for this campaign.")}</p>
        )}
        {funded && giveaway.legacy && (
          <p className="mt-3 text-sm">{t("The demo reward was locked after entries had opened.")}</p>
        )}
        {funded && (
          <p className="mt-3 text-sm">
            <a className="underline" href={`/giveaway/${giveaway.id}/proof`}>{t("Proof and verification")}</a>
          </p>
        )}
        <p className="mt-3 text-sm text-muted">
          {t("Testnet demonstration. The reward is fixed at 10 test XLM, has no real value and is funded by PRESSWIN, not the organizer.")}
          {` ${t(OPERATOR_LIMIT)}`}
        </p>
      </Card>
    </PageShell>
  );
}
