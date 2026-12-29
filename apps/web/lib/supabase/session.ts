import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { readSupabaseEnv } from "./env";

type CookieToSet = { name: string; value: string; options: CookieOptions };

const PROTECTED = /^\/(dashboard|create|request|requests|admin)(\/|$)/;

/** Refreshes the session cookie and keeps signed-out visitors off protected routes. */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  // When Supabase cannot match the login state it returns to the Site URL, not the callback.
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === "/" && searchParams.has("error") && searchParams.has("error_description")) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/callback";
    return NextResponse.redirect(url);
  }

  let response = NextResponse.next({ request });
  const env = readSupabaseEnv();
  let signedIn = false;

  if (env) {
    const supabase = createServerClient(env.url, env.anonKey, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list: CookieToSet[], headers?: Record<string, string>) => {
          for (const { name, value } of list) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of list) response.cookies.set(name, value, options);
          for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
        },
      },
    });
    // getUser validates the token with Supabase; a cookie alone is not trusted.
    const { data } = await supabase.auth.getUser();
    signedIn = data.user !== null;
  }

  if (!signedIn && PROTECTED.test(request.nextUrl.pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", request.nextUrl.pathname);
    const redirect = NextResponse.redirect(url);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }
  return response;
}
