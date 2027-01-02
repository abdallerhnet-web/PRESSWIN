import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { isUuid } from "@/lib/giveaway-input";
import { cancelCampaign, editCampaign } from "./actions";
import { editable } from "./editable";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit campaign" };

const field = "mt-1 w-full rounded-xl border border-muted bg-background px-4 py-3 text-base text-foreground";

/** Admin only, English only. */
export default async function EditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ failed?: string }>;
}) {
  const { id } = await params;
  const { failed } = await searchParams;
  const found = isUuid(id) ? await editable(id) : null;
  if (!found) notFound();
  const { row } = found;

  return (
    <div lang="en" dir="ltr">
      <PageShell title="Edit campaign" intro="You can change it until the reward is locked.">
        <Card className="max-w-lg">
          {failed && <p role="alert" className="mb-3 text-sm text-foreground font-semibold">Not saved. Check every field; the closing time must be in the future.</p>}
          <form action={editCampaign} className="flex flex-col gap-3">
            <input type="hidden" name="giveawayId" value={id} />
            <label className="text-sm font-semibold">
              Title
              <input dir="auto" name="title" required minLength={3} maxLength={120} defaultValue={row.title} className={field} />
            </label>
            <label className="text-sm font-semibold">
              Description, rules and eligibility
              <textarea dir="auto" name="description" rows={8} maxLength={5000} defaultValue={row.description} className={field} />
            </label>
            <label className="text-sm font-semibold">
              Advertised reward (display only)
              <input dir="auto" name="prize" required maxLength={500} defaultValue={row.prize_description} className={field} />
            </label>
            <label className="text-sm font-semibold">
              Closes (UTC)
              <input name="closesAt" type="datetime-local" required defaultValue={new Date(row.entry_end).toISOString().slice(0, 16)} className={field} />
            </label>
            <button type="submit" className={buttonVariants()}>Save changes</button>
          </form>
          <form action={cancelCampaign} className="mt-3">
            <input type="hidden" name="giveawayId" value={id} />
            <button type="submit" className={buttonVariants({ variant: "outline" })}>Cancel this campaign</button>
          </form>
        </Card>
      </PageShell>
    </div>
  );
}
