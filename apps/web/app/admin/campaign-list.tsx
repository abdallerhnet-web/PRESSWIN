import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { setHidden } from "./actions";
import { adminDb } from "./db";

interface Row {
  id: string;
  title: string;
  status: string;
  hidden: boolean;
  stellar_campaign_id: string | null;
  organizers: { user_id: string } | null;
}

/** Every reward campaign, with what an admin may still do to it. English only. */
export async function CampaignList({ userId }: { userId: string }) {
  const db = await adminDb();
  const result = db
    ? await db.from("giveaways").select("id, title, status, hidden, stellar_campaign_id, organizers(user_id)")
        .order("created_at", { ascending: false }).limit(100).returns<Row[]>()
    : null;

  return (
    <section>
      <h2 className="text-xl font-semibold">Reward campaigns</h2>
      {!result || result.error ? <p role="alert">Could not load.</p> : !result.data.length ? <p className="text-muted">No campaigns yet.</p> : (
        <ul className="mt-3 flex flex-col gap-6">
          {result.data.map((g) => {
            // The same rule as the edit page: your own, open and not yet locked.
            const editable = g.organizers?.user_id === userId && g.status === "open" && !g.stellar_campaign_id;
            return (
              <li key={g.id}>
                <Card>
                  <p dir="auto" className="font-semibold break-words">{g.title}</p>
                  <p className="text-sm text-muted">
                    {g.status} · {g.stellar_campaign_id ? "reward locked" : "no reward locked"}{g.hidden ? " · hidden" : ""}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <Link href={`/giveaway/${g.id}`} className="flex min-h-11 items-center underline">Open</Link>
                    {editable ? (
                      <Link href={`/giveaway/${g.id}/edit`} className="flex min-h-11 items-center underline">Edit or cancel</Link>
                    ) : (
                      <span className="text-sm text-muted">Cannot be edited</span>
                    )}
                    <form action={setHidden}>
                      <input type="hidden" name="giveawayId" value={g.id} />
                      <input type="hidden" name="hidden" value={String(!g.hidden)} />
                      <button type="submit" className={buttonVariants({ variant: "outline" })}>{g.hidden ? "Show in public lists" : "Hide from public lists"}</button>
                    </form>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
