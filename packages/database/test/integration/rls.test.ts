/**
 * Runs against a real Supabase stack with email confirmation off (`supabase start`).
 * Needs API_URL, ANON_KEY and SERVICE_ROLE_KEY. Never point this at production data.
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { before, test } from "node:test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { TABLE_COLUMNS } from "../../src/types";
import { linkXIdentity, makeAdmin } from "../support";

const env = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
};
const url = env("API_URL");
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) throw new Error("Refusing to run against a non-local database");

const client = (key: string) => createClient(url, key, { auth: { persistSession: false } });
const anon = client(env("ANON_KEY"));
const admin = client(env("SERVICE_ROLE_KEY"));
const run = randomUUID().slice(0, 8);
const password = "correct-horse-battery";

interface Person { db: SupabaseClient; id: string; email: string }

async function signUp(name: string, username = `${name}_${run}`): Promise<Person> {
  const db = client(env("ANON_KEY"));
  const email = `${name}-${run}@example.com`;
  const { data, error } = await db.auth.signUp({
    email, password, options: { data: { username, display_name: name } },
  });
  assert.ifError(error);
  assert.ok(data.session && data.user, "expected a session (confirmations must be off)");
  return { db, id: data.user.id, email };
}

let owner: Person;
let player: Person;
let other: Person;
let noX: Person;
const xId = (name: string) => `${name}_${run}_id`;
let organizerId: string;
let giveawayId: string;
let entryId: string;

const window = () => ({
  entry_start: new Date(Date.now() - 3_600_000).toISOString(),
  entry_end: new Date(Date.now() + 3_600_000).toISOString(),
});

before(async () => {
  owner = await signUp("owner");
  player = await signUp("player");
  other = await signUp("other", `owner_${run}`);
  noX = await signUp("nox");
  for (const [person, name] of [[owner, "owner"], [player, "player"], [other, "other"]] as const) {
    linkXIdentity(person.id, xId(name), `${name}_x`, `${name} name`);
  }
});

test("registration creates a profile and a taken username gets a fallback", async () => {
  const mine = await owner.db.from("profiles").select("username").single();
  assert.equal(mine.data?.username, `owner_${run}`);
  const theirs = await other.db.from("profiles").select("username").single();
  assert.match(theirs.data?.username ?? "", /^user_[0-9a-f]{24}$/);
});

test("an X identity fills the profile", async () => {
  const mine = await player.db.from("profiles").select("x_user_id, x_username, display_name, avatar_url").single();
  assert.deepEqual(mine.data, {
    x_user_id: xId("player"), x_username: "player_x", display_name: "player name",
    avatar_url: "https://pbs.twimg.com/a.jpg",
  });
});

test("users read only their own profile and cannot edit or forge it", async () => {
  const rows = await player.db.from("profiles").select("id");
  assert.deepEqual(rows.data, [{ id: player.id }]);
  for (const change of [{ display_name: "x" }, { x_user_id: "1" }, { x_username: "elon" }]) {
    assert.ok((await player.db.from("profiles").update(change).eq("id", player.id)).error);
  }
  assert.ifError((await noX.db.auth.updateUser({ data: { user_name: "fake", provider_id: "1" } })).error);
  assert.equal((await noX.db.from("profiles").select("x_user_id").single()).data?.x_user_id, null);
  assert.ok((await anon.from("profiles").select("id")).error);
});

test("an account without X cannot become an organizer", async () => {
  assert.ok((await noX.db.from("organizers").insert({ user_id: noX.id, display_name: "No" })).error);
});

test("organizers manage only their own giveaways and drafts are private", async () => {
  // Publishing is admin-only; a signed-in organizer alone is refused (see managed.test.ts).
  makeAdmin(owner.id);
  const org = await owner.db.from("organizers").insert({ user_id: owner.id, display_name: "Org" }).select("id").single();
  assert.ifError(org.error);
  organizerId = org.data!.id;
  const made = await owner.db.from("giveaways").insert({
    organizer_id: organizerId, title: "Test giveaway", prize_description: "A prize", prize_type: "other", ...window(),
  }).select("id").single();
  assert.ifError(made.error);
  giveawayId = made.data!.id;

  assert.deepEqual((await anon.from("giveaways").select("id").eq("id", giveawayId)).data, []);
  const forged = await player.db.from("giveaways").insert({
    organizer_id: organizerId, title: "Forged", prize_description: "x", prize_type: "other", ...window(),
  });
  assert.ok(forged.error);
  assert.deepEqual((await player.db.from("giveaways").update({ title: "Hacked" }).eq("id", giveawayId).select()).data, []);
  assert.ok((await owner.db.from("giveaways").update({ status: "drawn" }).eq("id", giveawayId)).error);
});

test("published giveaways are readable and their terms are locked", async () => {
  assert.ifError((await owner.db.from("giveaways").update({ status: "open" }).eq("id", giveawayId)).error);
  assert.equal((await anon.from("giveaways").select("id").eq("id", giveawayId)).data?.length, 1);
  assert.ok((await owner.db.from("giveaways").update({ title: "Changed" }).eq("id", giveawayId)).error);
});

const markFunded = async (id: string) =>
  assert.ifError((await admin.from("giveaways").update({ stellar_campaign_id: `test-${id}` }).eq("id", id)).error);
const enter = (db: SupabaseClient) => db.rpc("enter_giveaway", { p_giveaway_id: giveawayId });
const direct = (user: Person) => ({
  giveaway_id: giveawayId, user_id: user.id, social_platform: "x", social_user_id: user.id,
});

test("nobody can enter until the server records locked funds", async () => {
  assert.match((await enter(player.db)).error?.message ?? "", /not accepting/);
  assert.ok((await owner.db.from("giveaways").update({ stellar_campaign_id: "forged" }).eq("id", giveawayId)).error);
  for (const forged of [{ stellar_campaign_id: "forged" }, { legacy_unfunded: true }]) {
    const made = await owner.db.from("giveaways").insert({
      organizer_id: organizerId, title: "Forged funding", prize_description: "x", prize_type: "other", ...window(), ...forged,
    });
    assert.equal(made.error?.code, "42501");
  }
  assert.ok((await owner.db.from("giveaways").update({ legacy_unfunded: true }).eq("id", giveawayId)).error);
  await markFunded(giveawayId);
  assert.match((await owner.db.from("giveaways").update({ status: "cancelled" }).eq("id", giveawayId)).error?.message ?? "", /funded/);
});

test("one entry per X account, only through the function, and no edits", async () => {
  assert.ok((await player.db.from("entries").insert(direct(player))).error, "direct inserts are closed");
  assert.ok((await enter(anon)).error);
  assert.ok((await enter(noX.db)).error);
  assert.ok((await enter(owner.db)).error);

  const first = await enter(player.db);
  assert.ifError(first.error);
  entryId = first.data as string;
  assert.equal((await enter(player.db)).error?.code, "23505");

  const row = await player.db.from("entries").select("social_platform, social_user_id, entry_status").single();
  assert.deepEqual(row.data, { social_platform: "x", social_user_id: xId("player"), entry_status: "pending" });
  assert.ok((await player.db.from("entries").update({ entry_status: "eligible" }).eq("id", entryId)).error);
  assert.ok((await player.db.from("entries").delete().eq("id", entryId)).error);
  assert.deepEqual((await other.db.from("entries").select("id")).data, []);
  assert.equal((await owner.db.from("entries").select("id")).data?.length, 1);
});

test("ordinary users cannot create or change draws or pick winners", async () => {
  const draw = { giveaway_id: giveawayId, entries_snapshot_hash: "a".repeat(64) };
  assert.ok((await player.db.from("draws").insert(draw)).error);
  assert.ok((await owner.db.from("draws").insert(draw)).error);

  assert.ifError((await admin.from("giveaways").update({ status: "frozen" }).eq("id", giveawayId)).error);
  assert.ifError((await admin.from("draws").insert(draw)).error);
  assert.ok((await player.db.from("draws").update({ winner_entry_id: entryId }).eq("giveaway_id", giveawayId)).error);
  assert.ok((await owner.db.from("draws").delete().eq("giveaway_id", giveawayId)).error);
  assert.equal((await anon.from("draws").select("winner_entry_id").eq("giveaway_id", giveawayId)).data?.[0]?.winner_entry_id, null);
});

test("only the server writes Stellar records", async () => {
  const record = { giveaway_id: giveawayId, contract_id: "C", prize_stroops: 1, rules_text: "{}" };
  assert.ok((await owner.db.from("campaign_chain").insert(record)).error);
  assert.ifError((await admin.from("campaign_chain").insert(record)).error);
  assert.ok((await owner.db.from("campaign_chain").update({ claimed_by: "G" }).eq("giveaway_id", giveawayId)).error);
  assert.ok((await player.db.from("campaign_chain").delete().eq("giveaway_id", giveawayId)).error);
});

test("frozen entries cannot change, even for the server", async () => {
  assert.ok((await admin.from("entries").delete().eq("id", entryId)).error);
  assert.ok((await admin.from("entries").insert(direct(other))).error);
  assert.ok((await enter(other.db)).error);
});

test("live schema has the expected columns", async () => {
  for (const [table, columns] of Object.entries(TABLE_COLUMNS)) {
    const { error } = await admin.from(table).select(columns.join(",")).limit(1);
    assert.ifError(error);
  }
});

const publish = (db: SupabaseClient, entry_end = window().entry_end) =>
  db.rpc("create_giveaway", {
    p_title: "  Published ", p_description: "", p_prize_description: "A prize", p_prize_type: "other",
    p_entry_end: entry_end,
  });

test("create_giveaway is all or nothing and needs an X account", async () => {
  assert.match((await publish(other.db)).error?.message ?? "", /row-level security/);
  makeAdmin(other.id);
  assert.ok((await publish(anon)).error);
  assert.ok((await publish(noX.db)).error);
  assert.ok((await publish(other.db, new Date(Date.now() - 1000).toISOString())).error);
  assert.deepEqual((await admin.from("organizers").select("id").eq("user_id", other.id)).data, []);

  const made = await publish(other.db);
  assert.ifError(made.error);
  const seen = await anon.from("giveaways").select("title, status").eq("id", made.data as string).single();
  assert.deepEqual(seen.data, { title: "Published", status: "open" });
  assert.ifError((await publish(other.db)).error);
  assert.equal((await admin.from("organizers").select("id").eq("user_id", other.id)).data?.length, 1);
});

test("only the organizer lists participants, and closed giveaways refuse entries", async () => {
  const id = (await publish(other.db, new Date(Date.now() + 4000).toISOString())).data as string;
  const list = (db: SupabaseClient) => db.rpc("list_participants", { p_giveaway_id: id });
  await markFunded(id);
  assert.ifError((await player.db.rpc("enter_giveaway", { p_giveaway_id: id })).error);

  const mine = await list(other.db);
  assert.ifError(mine.error);
  assert.deepEqual((mine.data as { x_username: string }[]).map((p) => p.x_username), ["player_x"]);
  for (const db of [player.db, owner.db, anon]) assert.ok((await list(db)).error);

  await new Promise((resolve) => setTimeout(resolve, 5000));
  const late = await owner.db.rpc("enter_giveaway", { p_giveaway_id: id });
  assert.match(late.error?.message ?? "", /not accepting/);
});

test("wrong password is rejected and logout ends the session", async () => {
  const db = client(env("ANON_KEY"));
  assert.ok((await db.auth.signInWithPassword({ email: player.email, password: "wrong-password" })).error);
  assert.ifError((await db.auth.signInWithPassword({ email: player.email, password })).error);
  assert.ifError((await db.auth.signOut()).error);
  assert.equal((await db.auth.getSession()).data.session, null);
});
