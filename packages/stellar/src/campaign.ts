/**
 * Calls into the presswin-core contract. Server only: it takes the operator's
 * secret key. The winner's key never comes here; they sign in their own wallet.
 */
import {
  Address,
  authorizeEntry,
  BASE_FEE,
  Contract,
  Keypair,
  nativeToScVal,
  Operation,
  rpc,
  scValToNative,
  StrKey,
  Transaction,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";

/** Fixed here, not configurable: this library cannot sign for any other network. */
const PASSPHRASE = "Test SDF Network ; September 2015";
const RPC_URL = "https://soroban-testnet.stellar.org";

export interface CampaignClientConfig {
  contractId: string;
  operatorSecret: string;
}

export interface OnChainCampaign {
  status: "Funded" | "Frozen" | "Finalized" | "Claimed" | "Refunded";
  amount: bigint;
  closesAt: number;
  drawDeadline: number;
  claimDeadline: number;
  rulesHash: string;
  snapshotHash: string | null;
  signature: string | null;
  entryCount: number;
  round: number;
  winnerIndex: number | null;
  claimedBy: string | null;
}

export const isAccountAddress = (value: string) => StrKey.isValidEd25519PublicKey(value);

export function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function fromHex(hex: string): Uint8Array {
  if (!/^([0-9a-f]{2})+$/.test(hex)) throw new Error("Invalid hex");
  return Uint8Array.from(hex.match(/../g)!, (pair) => parseInt(pair, 16));
}

const bytes = (value: Uint8Array) => nativeToScVal(value, { type: "bytes" });
const u32 = (value: number) => nativeToScVal(value, { type: "u32" });
const u64 = (value: number | bigint) => nativeToScVal(value, { type: "u64" });

export function campaignClient(config: CampaignClientConfig) {
  const server = new rpc.Server(RPC_URL);
  const contract = new Contract(config.contractId);
  const operator = Keypair.fromSecret(config.operatorSecret);
  const id = (campaignId: string) => bytes(fromHex(campaignId));

  async function build(source: string, operation: xdr.Operation, seconds: number) {
    const account = await server.getAccount(source);
    return new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: PASSPHRASE })
      .addOperation(operation)
      .setTimeout(seconds)
      .build();
  }

  /** Sends a signed transaction and waits for the result. Returns its hash. */
  async function submit(tx: Transaction): Promise<string> {
    const sent = await server.sendTransaction(tx);
    if (sent.status !== "PENDING") throw new Error(`Stellar rejected the transaction: ${sent.status}`);
    const result = await server.pollTransaction(sent.hash, { attempts: 30 });
    if (result.status !== "SUCCESS") throw new Error(`Stellar transaction ${sent.hash}: ${result.status}`);
    return sent.hash;
  }

  async function invoke(method: string, ...args: xdr.ScVal[]): Promise<string> {
    const tx = await server.prepareTransaction(await build(operator.publicKey(), contract.call(method, ...args), 60));
    tx.sign(operator);
    return submit(tx);
  }

  return {
    createAndFund: (campaignId: string, stroops: bigint, closesAt: number, rulesHash: string, organizer: string) =>
      invoke("create_and_fund", id(campaignId), nativeToScVal(stroops, { type: "i128" }), u64(closesAt), bytes(fromHex(rulesHash)), bytes(fromHex(organizer))),
    freeze: (campaignId: string, snapshotHash: string, entryCount: number, round: number) =>
      invoke("freeze", id(campaignId), bytes(fromHex(snapshotHash)), u32(entryCount), u64(round)),
    finalize: (campaignId: string, signature: Uint8Array) => invoke("finalize", id(campaignId), bytes(signature)),

    refund: (campaignId: string) => invoke("refund", id(campaignId)),

    /** How many of an organizer's campaigns currently hold a prize. */
    async activeLocks(organizer: string): Promise<number> {
      const tx = await build(operator.publicKey(), contract.call("active", bytes(fromHex(organizer))), 30);
      const result = await server.simulateTransaction(tx);
      if (!rpc.Api.isSimulationSuccess(result) || !result.result) throw new Error("Could not read the lock count");
      return Number(scValToNative(result.result.retval));
    },

    async get(campaignId: string): Promise<OnChainCampaign> {
      const tx = await build(operator.publicKey(), contract.call("get", id(campaignId)), 30);
      const result = await server.simulateTransaction(tx);
      if (!rpc.Api.isSimulationSuccess(result) || !result.result) throw new Error("Campaign not found on Stellar");
      const raw = scValToNative(result.result.retval) as Record<string, unknown>;
      const status = raw.status as string | string[];
      return {
        status: (Array.isArray(status) ? status[0] : status) as OnChainCampaign["status"],
        amount: raw.amount as bigint,
        closesAt: Number(raw.closes_at),
        drawDeadline: Number(raw.draw_deadline),
        claimDeadline: Number(raw.claim_deadline),
        rulesHash: toHex(raw.rules_hash as Uint8Array),
        snapshotHash: raw.snapshot_hash ? toHex(raw.snapshot_hash as Uint8Array) : null,
        signature: raw.signature ? toHex(raw.signature as Uint8Array) : null,
        entryCount: Number(raw.entry_count),
        round: Number(raw.round),
        winnerIndex: raw.winner_index == null ? null : Number(raw.winner_index),
        claimedBy: (raw.claimed_by as string | undefined) ?? null,
      };
    },

    /**
     * The claim transaction for the winner to sign. The operator's approval is
     * already attached and covers only this campaign and this recipient.
     */
    async prepareClaim(campaignId: string, recipient: string): Promise<string> {
      const args = [id(campaignId), new Address(recipient).toScVal()];
      const draft = await build(recipient, contract.call("claim", ...args), 600);
      const first = await server.simulateTransaction(draft);
      if (!rpc.Api.isSimulationSuccess(first) || !first.result) throw new Error("This prize cannot be claimed now");
      const validUntil = first.latestLedger + 120;
      const auth = await Promise.all(
        first.result.auth.map((entry) =>
          entry.credentials().switch() === xdr.SorobanCredentialsType.sorobanCredentialsSourceAccount()
            ? entry
            : authorizeEntry(entry, operator, validUntil, PASSPHRASE),
        ),
      );
      const call = draft.operations[0] as Operation.InvokeHostFunction;
      // Simulate again so the fee covers checking the attached signature.
      const signed = await build(recipient, Operation.invokeHostFunction({ func: call.func, auth }), 600);
      const second = await server.simulateTransaction(signed);
      if (!rpc.Api.isSimulationSuccess(second)) throw new Error("This prize cannot be claimed now");
      return rpc.assembleTransaction(signed, second).build().toXDR();
    },

    /** Submits the claim after the winner signed it. Refuses any other transaction. */
    async submitClaim(campaignId: string, recipient: string, signedXdr: string): Promise<string> {
      const tx = TransactionBuilder.fromXDR(signedXdr, PASSPHRASE);
      if (!(tx instanceof Transaction) || tx.source !== recipient || tx.operations.length !== 1) {
        throw new Error("That is not the claim transaction");
      }
      const operation = tx.operations[0]!;
      const expected = (contract.call("claim", id(campaignId), new Address(recipient).toScVal()).body().value() as xdr.InvokeHostFunctionOp)
        .hostFunction()
        .toXDR("base64");
      if (operation.type !== "invokeHostFunction" || operation.func.toXDR("base64") !== expected) {
        throw new Error("That is not the claim transaction");
      }
      if (!tx.signatures.length) throw new Error("The transaction is not signed");
      return submit(tx);
    },
  };
}
