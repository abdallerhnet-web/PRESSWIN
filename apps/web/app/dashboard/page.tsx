import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { logout } from "@/app/auth/actions";
import { PageShell } from "@/components/page-shell";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  // proxy.ts already redirects; this check keeps the page safe without it.
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login?next=/dashboard");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, x_username")
    .eq("id", auth.user.id)
    .maybeSingle<{ display_name: string; x_username: string | null }>();

  return (
    <PageShell title="Dashboard" intro="Campaign management is not available yet.">
      <Card className="max-w-md">
        {profile ? (
          <>
            <h2 className="text-lg font-semibold">{profile.display_name}</h2>
            {profile.x_username ? (
              <p className="text-sm text-muted">@{profile.x_username}</p>
            ) : (
              <p role="alert" className="text-sm">No X account is linked. Log out, then continue with X.</p>
            )}
          </>
        ) : (
          <p role="alert" className="text-sm">Your profile could not be loaded. Try again shortly.</p>
        )}
        <form action={logout} className="mt-6">
          <button type="submit" className={buttonVariants({ variant: "outline" })}>Log out</button>
        </form>
      </Card>
    </PageShell>
  );
}
