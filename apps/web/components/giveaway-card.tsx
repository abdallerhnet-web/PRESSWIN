import Link from "next/link";
import { LocalTime } from "@/components/local-time";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { isAcceptingEntries } from "@/lib/giveaway-input";
import type { ListedGiveaway } from "@/lib/giveaways";

export function GiveawayCard({ giveaway }: { giveaway: ListedGiveaway }) {
  const funded = giveaway.campaignId !== null;
  const open = (funded || giveaway.legacy) && isAcceptingEntries(giveaway);
  return (
    <Link href={`/giveaway/${encodeURIComponent(giveaway.id)}`}>
      <Card className="h-full break-words hover:border-accent/50">
        <Badge>{open ? "Open" : "Closed"}</Badge>
        <h2 className="mt-4 text-lg font-semibold">{giveaway.title}</h2>
        <p className="mt-2 text-sm font-semibold">{funded ? "10 test XLM demo reward, funded by PRESSWIN" : "No reward locked"}</p>
        <p className="mt-2 line-clamp-2 text-sm text-muted">{`Organizer advertises (not escrowed): ${giveaway.prizeDescription}`}</p>
        <p className="mt-4 text-xs text-muted">
          {open ? "Closes " : "Closed "}
          <LocalTime iso={giveaway.closesAt} />
        </p>
      </Card>
    </Link>
  );
}
