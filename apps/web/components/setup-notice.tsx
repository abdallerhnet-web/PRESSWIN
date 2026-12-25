import { EmptyState } from "@/components/empty-state";

export function SetupNotice() {
  return (
    <EmptyState
      title="Accounts are not set up yet"
      body="This deployment has no Supabase project configured. See docs/DEVELOPMENT.md."
    />
  );
}
