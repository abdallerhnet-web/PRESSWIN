/**
 * Drives a running build (APP_URL) backed by a local Supabase. Real X login cannot run in tests,
 * so the session comes from a local email user that is given an X identity in the database.
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { createServerClient } from "@supabase/ssr";
import { linkXIdentity } from "../../../../packages/database/test/support";

const app = process.env.APP_URL ?? "http://localhost:3000";
const jar = new Map<string, string>();

async function request(path: string, body?: FormData): Promise<Response> {
  const response = await fetch(new URL(path, app), {
    method: body ? "POST" : "GET",
    body,
    redirect: "manual",
    headers: {
      cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "),
      ...(body ? { origin: new URL(app).origin } : {}),
    },
  });
  for (const line of response.headers.getSetCookie()) {
    const [pair = ""] = line.split(";");
    const at = pair.indexOf("=");
    const name = pair.slice(0, at);
    const value = pair.slice(at + 1);
    if (value) jar.set(name, value);
    else jar.delete(name);
  }
  return response;
}

const unescape = (s: string) =>
  s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/** Submits a page's form the way a browser without JavaScript would. */
async function submit(path: string, values: Record<string, string>): Promise<Response> {
  const html = await (await request(path)).text();
  const form = html.match(/<form[\s\S]*?<\/form>/)?.[0];
  assert.ok(form, `no form on ${path}`);
  const body = new FormData();
  for (const [tag] of form.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) {
    const name = tag.match(/name="([^"]*)"/)?.[1];
    if (name) body.set(unescape(name), unescape(tag.match(/value="([^"]*)"/)?.[1] ?? ""));
  }
  for (const [key, value] of Object.entries(values)) body.set(key, value);
  return request(path, body);
}

const location = (r: Response) => new URL(r.headers.get("location") ?? "", app).pathname;

test("Continue with X starts an OAuth request with PKCE", async () => {
  const started = await submit("/login", {});
  assert.equal(started.status, 303);
  const url = new URL(started.headers.get("location")!);
  assert.equal(url.pathname, "/auth/v1/authorize");
  assert.equal(url.searchParams.get("provider"), "x");
  assert.equal(url.searchParams.get("redirect_to"), `${process.env.APP_URL}/auth/callback`);
  assert.ok(url.searchParams.get("code_challenge"));

  const provider = await fetch(url, { redirect: "manual" });
  assert.equal(new URL(provider.headers.get("location")!).hostname, "x.com");
});

test("a failed callback returns to login", async () => {
  const failed = await request("/auth/callback?error=access_denied");
  assert.equal(location(failed), "/login");

  jar.clear(); // the test above left a login cookie behind
  const noCode = await request("/auth/callback");
  assert.match(noCode.headers.get("location")!, /error=X-NOCODE/);

  const noCookie = await request("/auth/callback?code=not-a-real-code");
  assert.match(noCookie.headers.get("location")!, /error=X-NOCOOKIE/);

  const stale = await request("/?error=invalid_request&error_code=bad_oauth_state&error_description=expired");
  assert.equal(location(stale), "/auth/callback");
});

test("protected dashboard, signed-in profile and logout", async () => {
  const id = randomUUID().slice(0, 8);
  jar.clear();

  const blocked = await request("/dashboard");
  assert.equal(blocked.status, 307);
  assert.equal(location(blocked), "/login");

  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (list: { name: string; value: string }[]) => {
        for (const { name, value } of list) jar.set(name, value);
      },
    },
  });
  const { data, error } = await supabase.auth.signUp({ email: `web-${id}@example.com`, password: "correct-horse-battery" });
  assert.ifError(error);
  linkXIdentity(data.user!.id, `${id}_id`, `web_${id}`, "Web Tester");

  const dashboard = await request("/dashboard");
  assert.equal(dashboard.status, 200);
  const html = await dashboard.text();
  assert.match(html, /Web Tester/);
  assert.ok(html.includes(`web_${id}`));

  const out = await submit("/dashboard", {});
  assert.equal(location(out), "/");
  assert.equal((await request("/dashboard")).status, 307);
});
