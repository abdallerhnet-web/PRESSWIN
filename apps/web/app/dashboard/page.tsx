import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { PageShell } from "@/components/page-shell";

export const metadata: Metadata = { title: "Organizer dashboard" };

export default function DashboardPage() {
  return (
    <PageShell title="Organizer dashboard" intro="Manage campaigns, entries and payouts.">
      <EmptyState title="Coming soon" body="Sign-in and campaign management are not available yet." />
    </PageShell>
  );
}
