import type { Giveaway } from "@presswin/shared";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export function GiveawayCard({ giveaway }: { giveaway: Giveaway }) {
  return (
    <Link href={`/giveaway/${encodeURIComponent(giveaway.id)}`}>
      <Card className="h-full hover:border-accent/50">
        <Badge>{giveaway.status.replace("_", " ")}</Badge>
        <h2 className="mt-4 text-lg font-semibold">{giveaway.title}</h2>
        <p className="mt-2 line-clamp-2 text-sm text-muted">{giveaway.description}</p>
      </Card>
    </Link>
  );
}
