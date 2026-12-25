import assert from "node:assert/strict";
import { test } from "node:test";
import { parseRegistration, safeNextPath } from "../lib/auth-validation";
import { readSupabaseEnv } from "../lib/supabase/env";

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

test("registration input is validated", () => {
  const good = { email: "a@example.com", password: "12345678", username: "Ada_1", displayName: "Ada" };
  assert.deepEqual(parseRegistration(form(good)), { ...good, username: "ada_1" });
  for (const bad of [{ email: "no" }, { password: "short" }, { username: "user_x" }, { displayName: "" }]) {
    assert.ok("error" in parseRegistration(form({ ...good, ...bad })));
  }
});

test("redirects stay on this site", () => {
  assert.equal(safeNextPath("/explore"), "/explore");
  for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", null]) {
    assert.equal(safeNextPath(bad), "/dashboard");
  }
});

test("environment validation refuses secret keys and half configuration", () => {
  const set = (url?: string, key?: string) => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url) process.env.NEXT_PUBLIC_SUPABASE_URL = url;
    if (key) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = key;
  };
  set();
  assert.equal(readSupabaseEnv(), null);
  set("https://x.supabase.co");
  assert.throws(() => readSupabaseEnv());
  set("https://x.supabase.co", "sb_secret_abc");
  assert.throws(() => readSupabaseEnv(), /secret key/);
  const jwt = `h.${Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url")}.s`;
  set("https://x.supabase.co", jwt);
  assert.throws(() => readSupabaseEnv(), /secret key/);
  set("https://x.supabase.co", "sb_publishable_abc");
  assert.ok(readSupabaseEnv());
});
