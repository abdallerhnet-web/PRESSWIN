import { NextResponse, type NextRequest } from "next/server";
import { NEXT_COOKIE, safeNextPath } from "@/lib/auth-redirect";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Where Supabase sends the browser after X login. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const supabase = await createSupabaseServerClient();

  let ok = false;
  if (supabase && code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
    // The first session carries X access and refresh tokens. PRESSWIN does not use them,
    // so replace it at once with a refreshed session, which does not contain them.
    if (ok) ok = !(await supabase.auth.refreshSession()).error;
  }

  const next = safeNextPath(request.cookies.get(NEXT_COOKIE)?.value);
  const response = NextResponse.redirect(new URL(ok ? next : "/login?error=x", request.url));
  response.cookies.delete(NEXT_COOKIE);
  return response;
}
