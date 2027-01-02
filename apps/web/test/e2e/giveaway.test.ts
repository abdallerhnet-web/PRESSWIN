/** The whole journey against a running build and a local Supabase, with two X-linked test users. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { linkXIdentity, makeAdmin } from "../../../../packages/database/test/support";

const app = process.env.APP_URL ?? "http://localhost:3000";
const unescape = (s: string) =>
  s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

function browser() {
  const jar = new Map<string, string>();
  let userId = "";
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
      if (pair.slice(at + 1)) jar.set(pair.slice(0, at), pair.slice(at + 1));
      else jar.delete(pair.slice(0, at));
    }
    return response;
  }
  const page = async (path: string) => (await request(path)).text();

  /** Submits the page's first form the way a browser without JavaScript would. */
  async function submit(path: string, values: Record<string, string> = {}): Promise<Response> {
    const form = (await page(path)).match(/<form[\s\S]*?<\/form>/)?.[0];
    assert.ok(form, `no form on ${path}`);
    const body = new FormData();
    for (const [tag] of form.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) {
      const name = tag.match(/name="([^"]*)"/)?.[1];
      if (name) body.set(unescape(name), unescape(tag.match(/value="([^"]*)"/)?.[1] ?? ""));
    }
    for (const [key, value] of Object.entries(values)) body.set(key, value);
    return request(path, body);
  }

  async function signIn(handle: string): Promise<void> {
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      cookies: {
        getAll: () => [...jar].map(([name, value]) => ({ name, value })),
        setAll: (list: { name: string; value: string }[]) => {
          for (const { name, value } of list) jar.set(name, value);
        },
      },
    });
    const { data, error } = await supabase.auth.signUp({ email: `${handle}@example.com`, password: "correct-horse-battery" });
    assert.ifError(error);
    linkXIdentity(data.user!.id, `${handle}_id`, handle, `Name ${handle}`);
    userId = data.user!.id;
  }
  return { request, page, submit, signIn, id: () => userId };
}

const location = (r: Response) => new URL(r.headers.get("location") ?? "", app).pathname;

test("publish, list, enter once, view participants", async () => {
  const run = randomUUID().slice(0, 8);
  const [organizer, player, visitor] = [browser(), browser(), browser()];
  await organizer.signIn(`org_${run}`);
  await player.signIn(`ply_${run}`);
  assert.equal(location(await player.request("/create")), "/request");
  makeAdmin(organizer.id());

  assert.equal(location(await visitor.request("/create")), "/login");
  const created = await organizer.submit("/create", {
    title: `Journey ${run}`, description: "Rules", prize: "A shirt", prizeType: "physical",
    closesAt: new Date(Date.now() + 86_400_000).toISOString().slice(0, 16), tzOffset: "0",
  });
  const path = location(created);
  assert.match(path, /^\/giveaway\/[0-9a-f-]{36}$/);
  const id = path.split("/").pop()!;

  // Unfunded: not listed, no entries, and only the organizer can lock the prize.
  assert.ok(!(await visitor.page("/explore")).includes(`Journey ${run}`));
  assert.ok((await visitor.page(path)).includes("Entries open once the prize is locked."));
  assert.ok((await organizer.page(path)).includes("Lock 10 test XLM"));
  const unfunded = await visitor.page(path);
  assert.ok(unfunded.includes("No reward locked"));
  assert.ok(!unfunded.includes("demo reward, locked on Stellar"));
  const admin = createClient(process.env.API_URL!, process.env.SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  // A giveaway from before Task 005 stays listed and open, and claims no locked reward.
  assert.ifError((await admin.from("giveaways").update({ legacy_unfunded: true }).eq("id", id)).error);
  const listed = await visitor.page("/explore");
  assert.ok(listed.includes(`Journey ${run}`) && listed.includes("No reward locked"));
  assert.ok((await visitor.page(path)).includes("Log in with X to enter"));
  assert.ifError((await admin.from("giveaways").update({ legacy_unfunded: false }).eq("id", id)).error);
  // Stands in for the Stellar lock, which the testnet check covers.
  assert.ifError((await admin.from("giveaways").update({ stellar_campaign_id: `test-${id}` }).eq("id", id)).error);

  assert.ok((await visitor.page("/explore")).includes(`Journey ${run}`));
  assert.ok((await visitor.page(path)).includes("Log in with X to enter"));
  assert.ok((await organizer.page(path)).includes("View participants"));

  assert.equal(location(await player.submit(path)), path);
  assert.ok((await player.page(path)).includes("You are entered."));
  assert.ok(!(await player.page(path)).includes("Enter campaign"));
  // A second attempt says so once, not next to "You are entered."
  const again = await player.page(`${path}?enter=duplicate`);
  assert.ok(again.includes("You have already entered."));
  assert.ok(!again.includes("You are entered."));

  const people = await organizer.page(`/dashboard/${id}`);
  assert.ok(people.includes(`@ply_${run}`));
  assert.equal((await player.request(`/dashboard/${id}`)).status, 404);

  // Hiding takes it off the public lists only: the direct link and entry stay.
  assert.equal((await player.request("/admin")).status, 404);
  assert.ok((await organizer.page("/admin")).includes(`Journey ${run}`));
  assert.ifError((await admin.from("giveaways").update({ hidden: true }).eq("id", id)).error);
  assert.ok(!(await visitor.page("/explore")).includes(`Journey ${run}`));
  assert.ok((await player.page(path)).includes("You are entered."));
  assert.ok((await organizer.page("/admin")).includes("Show in public lists"));
  assert.ok((await organizer.page("/dashboard")).includes("Entries: 1"));
});
