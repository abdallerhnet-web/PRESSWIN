#!/usr/bin/env node
/**
 * Independent check of a PRESSWIN draw. It does not use the PRESSWIN website or
 * any PRESSWIN code: it takes the published evidence file, reads the campaign
 * from Stellar testnet and the random number from drand, and redoes the maths.
 *
 *   npm install @stellar/stellar-sdk@16 @noble/curves@1.9.7
 *   node verify-draw.mjs evidence.json [--entry <your entry ID>] [--wasm presswin_core.wasm]
 *
 * Exit code 0 means every check passed. See docs/VERIFY_A_DRAW.md.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { bls12_381 } from "@noble/curves/bls12-381";
import { Account, Address, Contract, Keypair, rpc, scValToNative, TransactionBuilder, xdr } from "@stellar/stellar-sdk";

const PASSPHRASE = "Test SDF Network ; September 2015";
const RPC_URL = "https://soroban-testnet.stellar.org";
// drand quicknet. Pinned here so neither the website nor the contract can swap it.
const DRAND_CHAIN = "52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971";
const DRAND_GENESIS = 1692803367;
const DRAND_PERIOD = 3;
const DRAND_KEY =
  "03cf0f2896adee7eb8b5f01fcad3912212c437e0073e911fb90022d3e760183c8c4b450b6a0a6c3ac6a5776a2d1064510d1fec758c921cc22b0e17e63aaf4bcb5ed66304de9cf809bd274ca73bab4af5a6e9c76a4bc09e76eae8991ef5ece45a01a714f2edb74119a2f2b0d5a7c75ba902d163700a61bc224ededd8e63aef7be1aaf8e93d7a9718b047ccddb3eb5d68b0e5db2b6bfbb01c867749cadffca88b36c24f3012ba09fc4d3022c5c37dce0f977d3adb5d183c7477c442b1f04515273";
const DST = "BLS_SIG_BLS12381G1_XMD:SHA-256_SSWU_RO_NUL_";

const sha256 = (...parts) => createHash("sha256").update(Buffer.concat(parts.map((p) => Buffer.from(p)))).digest();
const hex = (bytes) => Buffer.from(bytes).toString("hex");

let failed = false;
function check(ok, label) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
  if (!ok) failed = true;
  return ok;
}

function args() {
  const [file, ...rest] = process.argv.slice(2);
  const options = {};
  for (let i = 0; i < rest.length; i += 2) {
    if (!["--entry", "--wasm"].includes(rest[i]) || !rest[i + 1]) usage();
    options[rest[i].slice(2)] = rest[i + 1];
  }
  if (!file) usage();
  return { file, ...options };
}
function usage() {
  console.error("Usage: node verify-draw.mjs evidence.json [--entry ID] [--wasm presswin_core.wasm]");
  process.exit(2);
}

async function main() {
  const { file, entry, wasm } = args();
  const evidence = JSON.parse(readFileSync(file, "utf8"));
  const { giveawayId, contractId, campaignId, rules, entries } = evidence;
  if (![giveawayId, contractId, campaignId, rules].every((v) => typeof v === "string") || !Array.isArray(entries)) {
    throw new Error("Not a PRESSWIN evidence file");
  }
  console.log(`Contract ${contractId}\nCampaign ${campaignId}\n`);

  check(hex(sha256(`presswin:campaign:${giveawayId}`)) === campaignId, "The campaign ID belongs to this giveaway");

  const server = new rpc.Server(RPC_URL);
  const contract = new Contract(contractId);
  // A read-only call: the source account is never used or charged.
  async function read(method, ...params) {
    const tx = new TransactionBuilder(new Account(Keypair.random().publicKey(), "0"), { fee: "100", networkPassphrase: PASSPHRASE })
      .addOperation(contract.call(method, ...params))
      .setTimeout(30)
      .build();
    const result = await server.simulateTransaction(tx);
    if (!rpc.Api.isSimulationSuccess(result) || !result.result) throw new Error(`Could not read "${method}" from the contract`);
    return scValToNative(result.result.retval);
  }

  const code = hex(sha256(await server.getContractWasmByContractId(contractId)));
  if (wasm) check(code === hex(sha256(readFileSync(wasm))), `The deployed code is the code you built (${code})`);
  else console.log(`SKIP  Deployed code hash is ${code}. Pass --wasm to compare it with your own build`);

  const config = await read("config");
  check(
    hex(config.drand_key) === DRAND_KEY && Number(config.drand_genesis) === DRAND_GENESIS && Number(config.drand_period) === DRAND_PERIOD,
    "The contract draws from drand quicknet",
  );

  const id = Buffer.from(campaignId, "hex");
  const campaign = await read("get", xdr.ScVal.scvBytes(id));
  const status = [campaign.status].flat()[0];
  check(hex(sha256(rules)) === hex(campaign.rules_hash), "The rules match the ones committed when the prize was locked");

  if (campaign.winner_index == null || !campaign.signature || !campaign.snapshot_hash) {
    check(false, `The campaign has been drawn (status: ${status})`);
    return;
  }

  // The entry list: same entries, same number, none twice.
  const sorted = [...entries].sort();
  const snapshot = sha256(["presswin:snapshot:v1", giveawayId, ...sorted].join("\n"));
  check(new Set(sorted).size === sorted.length, "No entry appears twice");
  check(sorted.length === Number(campaign.entry_count), `The list has the ${campaign.entry_count} entries that were frozen`);
  const sameList = check(hex(snapshot) === hex(campaign.snapshot_hash), "The list matches the frozen fingerprint");

  // The random number: fetched from drand and its signature verified here.
  const round = BigInt(campaign.round);
  const response = await fetch(`https://api.drand.sh/${DRAND_CHAIN}/public/${round}`);
  if (!response.ok) throw new Error(`drand answered ${response.status}`);
  const published = Buffer.from((await response.json()).signature, "hex");
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(round);
  check(
    bls12_381.verifyShortSignature(published, sha256(message), Buffer.from(DRAND_KEY, "hex"), { DST }),
    `drand round ${round} carries a valid drand signature`,
  );
  const signature = bls12_381.G1.ProjectivePoint.fromHex(published).toRawBytes(false);
  check(hex(signature) === hex(campaign.signature), "The contract used exactly that signature");

  // The winner.
  const seed = sha256("presswin:draw:v1", new Address(contractId).toScVal().toXDR(), id, campaign.snapshot_hash, signature);
  const count = BigInt(campaign.entry_count);
  const max = 2n ** 64n - 1n;
  const limit = max - (max % count);
  let index = null;
  for (let i = 0; index === null; i++) {
    const counter = Buffer.alloc(4);
    counter.writeUInt32BE(i);
    const value = sha256(seed, counter).readBigUInt64BE(0);
    if (value < limit) index = Number(value % count);
  }
  check(index === Number(campaign.winner_index), `Recomputed winner is number ${index + 1} of ${count}, as the contract says`);

  if (sameList) console.log(`\nWinning entry ID: ${sorted[index]}`);
  if (entry) {
    check(sorted.includes(entry), `Your entry ${entry} is in the frozen list`);
    if (sameList) console.log(sorted[index] === entry ? "Your entry won." : "Your entry did not win.");
  }
}

try {
  await main();
} catch (error) {
  check(false, error instanceof Error ? error.message : String(error));
}
console.log(failed ? "\nVERIFICATION FAILED" : "\nVERIFIED");
process.exitCode = failed ? 1 : 0;
