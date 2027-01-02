import Link from "next/link";
import { Countdown } from "@/components/countdown";
import { LocalTime } from "@/components/local-time";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { isAcceptingEntries } from "@/lib/giveaway-input";
import { getT } from "@/lib/i18n/server";
import type { ListedGiveaway } from "@/lib/giveaways";

export async function GiveawayCard({ giveaway }: { giveaway: ListedGiveaway }) {
  const t = await getT();
  const funded = giveaway.campaignId !== null;
  const open = (funded || giveaway.legacy) && isAcceptingEntries(giveaway);
  const drawn = giveaway.status === "drawn" || giveaway.status === "completed";
  const reward = !funded ? "No reward locked"
    : giveaway.status === "completed" ? "10 test XLM demo reward, paid to the winner"
    : open ? "10 test XLM locked on Stellar, funded by PRESSWIN"
    : "10 test XLM demo reward, funded by PRESSWIN";
  return (
    <Link href={`/giveaway/${encodeURIComponent(giveaway.id)}`}>
      <Card className="h-full overflow-hidden break-words hover:border-accent/50">
        <Badge>{t(open ? "Open" : drawn ? "Drawn" : "Closed")}</Badge>
        <h2 dir="auto" className="mt-4 font-display text-lg font-semibold">{giveaway.title}</h2>
        <p className="mt-2 text-sm font-semibold text-accent">{t(reward)}</p>
        <p className="mt-2 line-clamp-2 text-sm text-muted">{t("Organizer advertises (not deposited, not verified): {prize}", { prize: giveaway.prizeDescription })}</p>
        <div className="ticket-tear -mx-6 mt-5" />
        <p className="mt-4 text-xs text-muted">
          {t(open ? "Closes" : "Closed")}{" "}
          <LocalTime iso={giveaway.closesAt} />
        </p>
        {(funded || giveaway.legacy) && giveaway.status === "open" && (
          <Countdown closesAt={giveaway.closesAt} serverNow={Date.now()} />
        )}
      </Card>
    </Link>
  );
}
