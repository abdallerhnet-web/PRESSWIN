import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("server signing is fixed to testnet and no environment variable can change it", () => {
  const library = readFileSync(new URL("../../../packages/stellar/src/campaign.ts", import.meta.url), "utf8");
  const config = readFileSync(new URL("../lib/chain/config.ts", import.meta.url), "utf8");
  assert.match(library, /const PASSPHRASE = "Test SDF Network ; September 2015";/);
  assert.match(library, /const RPC_URL = "https:\/\/soroban-testnet\.stellar\.org";/);
  assert.doesNotMatch(library, /process\.env|Public Global|mainnet/i);
  assert.doesNotMatch(config, /STELLAR_RPC_URL|STELLAR_NETWORK|passphrase|Public Global/);
});
