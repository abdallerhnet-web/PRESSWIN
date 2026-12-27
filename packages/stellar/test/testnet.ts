/** Full campaign flow on testnet through the app's own library. Run in CI. */
import { createHash, randomBytes } from "node:crypto";
import { Address, BASE_FEE, Contract, Keypair, nativeToScVal, rpc, Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
import { campaignClient, fromHex, toHex } from "../src/campaign";
import { DRAND, fetchSignature, roundAt, roundTime } from "../src/drand";
import { sameSignature, winnerIndex } from "../src/verify";

const { CONTRACT_ID, OPERATOR_SECRET, WINNER_SECRET } = process.env;
if (!CONTRACT_ID || !OPERATOR_SECRET || !WINNER_SECRET) throw new Error("Missing test environment");

const passphrase = "Test SDF Network ; September 2015";
const client = campaignClient({ rpcUrl: "https://soroban-testnet.stellar.org", passphrase, contractId: CONTRACT_ID, operatorSecret: OPERATOR_SECRET });
const hash = (text: string) => createHash("sha256").update(text).digest("hex");
const now = () => Math.floor(Date.now() / 1000);
const sleepUntil = (time: number) => new Promise((done) => setTimeout(done, Math.max(0, time - now()) * 1000));
const tx = (label: string, h: string) => console.log(`TX ${label} https://stellar.expert/explorer/testnet/tx/${h}`);

const id = toHex(randomBytes(32));
const closesAt = now() + 45;
tx("lock", await client.createAndFund(id, 100_000_000n, closesAt, hash("test rules")));
await client.refund(id).then(
  () => { throw new Error("Early refund was accepted"); },
  () => console.log("REFUSED refund before the deadline"),
);
await sleepUntil(closesAt + 15);
const round = roundAt(now() + 120);
tx("freeze", await client.freeze(id, hash("test entries"), 5, round));
await sleepUntil(roundTime(round) + 6);
tx("draw", await client.finalize(id, await fetchSignature(round)));

const winner = Keypair.fromSecret(WINNER_SECRET);
const unsigned = await client.prepareClaim(id, winner.publicKey());
await client.submitClaim(id, winner.publicKey(), unsigned).then(
  () => { throw new Error("Unsigned claim was accepted"); },
  () => console.log("Unsigned claim refused"),
);
// Attacks sent straight to the network, around the app's own checks.
const server = new rpc.Server("https://soroban-testnet.stellar.org");
const attacker = Keypair.random();
if (!(await fetch(`https://friendbot.stellar.org?addr=${attacker.publicKey()}`)).ok) throw new Error("Friendbot failed");
async function mustFail(label: string, transaction: Transaction) {
  const sent = await server.sendTransaction(transaction);
  if (sent.status === "PENDING" && (await server.pollTransaction(sent.hash, { attempts: 30 })).status === "SUCCESS") {
    throw new Error(`${label} succeeded`);
  }
  console.log(`REFUSED ${label}`);
}
// The winner's claim, signed by someone else.
const stolen = TransactionBuilder.fromXDR(unsigned, passphrase) as Transaction;
stolen.sign(attacker);
await mustFail("winner claim signed by another wallet", stolen);
// The attacker's own claim, without the operator's approval.
const own = new TransactionBuilder(await server.getAccount(attacker.publicKey()), { fee: BASE_FEE, networkPassphrase: passphrase })
  .addOperation(new Contract(CONTRACT_ID).call("claim", nativeToScVal(fromHex(id), { type: "bytes" }), new Address(attacker.publicKey()).toScVal()))
  .setTimeout(60)
  .build();
const prepared = await server.prepareTransaction(own);
prepared.sign(attacker);
await mustFail("claim without operator approval", prepared);
if ((await client.get(id)).status !== "Finalized") throw new Error("Prize moved");

const claim = TransactionBuilder.fromXDR(unsigned, passphrase);
claim.sign(winner); // Stands in for the winner's wallet.
tx("claim", await client.submitClaim(id, winner.publicKey(), claim.toXDR()));

const final = await client.get(id);
if (final.status !== "Claimed" || final.claimedBy !== winner.publicKey()) throw new Error(`Unexpected state ${final.status}`);
const recomputed = await winnerIndex({
  contractXdr: new Uint8Array(new Address(CONTRACT_ID).toScVal().toXDR()),
  campaignId: fromHex(id),
  snapshotHash: fromHex(final.snapshotHash!),
  signature: fromHex(final.signature!),
  count: final.entryCount,
});
if (recomputed !== final.winnerIndex) throw new Error("Browser recomputation disagrees with the contract");
const published = (await (await fetch(`https://api.drand.sh/${DRAND.chain}/public/${final.round}`)).json()) as { signature: string };
if (!sameSignature(fromHex(published.signature), fromHex(final.signature!))) throw new Error("Signature mismatch");
console.log(`PASS winner index ${final.winnerIndex}, recomputed ${recomputed}`);
