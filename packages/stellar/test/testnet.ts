/** Full campaign flow on testnet through the app's own library. Run in CI. */
import { createHash, randomBytes } from "node:crypto";
import { Keypair, TransactionBuilder } from "@stellar/stellar-sdk";
import { campaignClient, toHex } from "../src/campaign";
import { fetchSignature, roundAt, roundTime } from "../src/drand";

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
const claim = TransactionBuilder.fromXDR(unsigned, passphrase);
claim.sign(winner); // Stands in for the winner's wallet.
tx("claim", await client.submitClaim(id, winner.publicKey(), claim.toXDR()));

const final = await client.get(id);
if (final.status !== "Claimed" || final.claimedBy !== winner.publicKey()) throw new Error(`Unexpected state ${final.status}`);
console.log(`PASS winner index ${final.winnerIndex}`);
