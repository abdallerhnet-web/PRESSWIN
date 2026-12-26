import assert from "node:assert/strict";
import { test } from "node:test";
import { completeXLogin, scrub, toLoginErrorRef, type CallbackAuthClient } from "../lib/auth-callback";

function client(exchange: unknown = null, refresh: unknown = null) {
  const calls: string[] = [];
  const supabase: CallbackAuthClient = {
    auth: {
      exchangeCodeForSession: async () => (calls.push("exchange"), { error: exchange }),
      refreshSession: async () => (calls.push("refresh"), { error: refresh }),
    },
  };
  return { supabase, calls };
}
const query = (s: string) => new URLSearchParams(s);

test("successful callback exchanges then refreshes", async () => {
  const { supabase, calls } = client();
  assert.equal(await completeXLogin(query("code=abc"), supabase), null);
  assert.deepEqual(calls, ["exchange", "refresh"]);
});

test("missing authorization code", async () => {
  const { supabase, calls } = client();
  const failure = await completeXLogin(query(""), supabase);
  assert.equal(failure?.ref, "X-NOCODE");
  assert.deepEqual(calls, []);
});

test("expired or invalid state", async () => {
  const failure = await completeXLogin(
    query("error=invalid_request&error_code=bad_oauth_state&error_description=OAuth+state+has+expired"),
    client().supabase,
  );
  assert.equal(failure?.ref, "X-STATE");
  assert.equal(failure?.message, "OAuth state has expired");
});

test("failed session exchange", async () => {
  const { supabase, calls } = client({ name: "AuthApiError", message: "invalid grant", status: 400 });
  const failure = await completeXLogin(query("code=abc"), supabase);
  assert.deepEqual(
    [failure?.ref, failure?.stage, failure?.name, failure?.status],
    ["X-EXCHANGE", "exchange", "AuthApiError", 400],
  );
  assert.deepEqual(calls, ["exchange"]);
});

test("missing verifier cookie and failed refresh are told apart", async () => {
  const missing = client({ name: "AuthPKCECodeVerifierMissingError", code: "pkce_code_verifier_not_found" });
  assert.equal((await completeXLogin(query("code=abc"), missing.supabase))?.ref, "X-NOCOOKIE");
  const refresh = client(null, { name: "AuthApiError" });
  assert.equal((await completeXLogin(query("code=abc"), refresh.supabase))?.ref, "X-REFRESH");
});

test("logs and login references are safe", () => {
  const secret = "eyJhbGciOiJIUzI1NiJ9.payload.signature";
  const cleaned = scrub(`bad code=12345 token ${secret}\nnext`)!;
  assert.ok(!cleaned.includes("12345") && !cleaned.includes(secret) && !cleaned.includes("\n"));
  assert.equal(scrub("AuthPKCECodeVerifierMissingError"), "AuthPKCECodeVerifierMissingError");
  assert.equal(toLoginErrorRef("<script>"), "X-UNKNOWN");
  assert.equal(toLoginErrorRef("toString"), "X-UNKNOWN");
});
