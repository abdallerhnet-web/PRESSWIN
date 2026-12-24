import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { PageShell } from "@/components/page-shell";

export const metadata: Metadata = { title: "Create a giveaway" };

export default function CreatePage() {
  return (
    <PageShell title="Create a giveaway" intro="Set a prize, rules and closing time.">
      <EmptyState title="Coming soon" body="Creating giveaways is not available yet." />
    </PageShell>
  );
}
