import { NextResponse, type NextRequest } from "next/server";
import { completeXLogin, logLoginFailure } from "@/lib/auth-callback";
import { NEXT_COOKIE, safeNextPath } from "@/lib/auth-redirect";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Where Supabase sends the browser after X login. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  // Presence only, read before the exchange removes it. Cookie values are never logged.
  const hasVerifierCookie = request.cookies.getAll().some((c) => c.name.includes("-code-verifier"));

  const failure = await completeXLogin(params, await createSupabaseServerClient());
  if (failure) {
    logLoginFailure({
      ...failure,
      hasCode: params.has("code"),
      hasVerifierCookie,
      hasNextCookie: request.cookies.has(NEXT_COOKIE),
      host: request.headers.get("host") ?? undefined,
    });
  }

  const next = safeNextPath(request.cookies.get(NEXT_COOKIE)?.value);
  const target = failure ? `/login?error=${failure.ref}` : next;
  const response = NextResponse.redirect(new URL(target, request.url));
  response.cookies.delete(NEXT_COOKIE);
  return response;
}
