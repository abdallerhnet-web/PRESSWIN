/** Nominal ID types stop, for example, a UserId being passed as a GiveawayId. */
export type Id<Name extends string> = string & { readonly __brand: Name };
export type UserId = Id<"User">;
export type OrganizerId = Id<"Organizer">;
export type GiveawayId = Id<"Giveaway">;
export type PrizeId = Id<"Prize">;
export type EntryId = Id<"Entry">;
export type DrawId = Id<"Draw">;
export type WinnerId = Id<"Winner">;
export type TransactionId = Id<"Transaction">;
export type AuditEventId = Id<"AuditEvent">;

/** ISO 8601 UTC timestamp. */
export type IsoDateTime = string;
/** Integer amount in the asset's smallest unit, as a string to avoid precision loss. */
export type BaseUnits = string;
export type StellarNetwork = "testnet" | "mainnet";
export type SocialProvider = "google" | "x" | "discord";

export interface User {
  id: UserId;
  displayName: string;
  avatarUrl: string | null;
  provider: SocialProvider;
  createdAt: IsoDateTime;
}

export interface Organizer {
  id: OrganizerId;
  userId: UserId;
  name: string;
  slug: string;
  verifiedAt: IsoDateTime | null;
  createdAt: IsoDateTime;
}

export type GiveawayStatus =
  | "draft"
  | "awaiting_funding"
  | "open"
  | "frozen"
  | "drawn"
  | "completed"
  | "cancelled";

export interface Giveaway {
  id: GiveawayId;
  organizerId: OrganizerId;
  title: string;
  description: string;
  prizeDescription: string;
  prizeType: "crypto" | "physical" | "digital" | "other";
  status: GiveawayStatus;
  opensAt: IsoDateTime;
  closesAt: IsoDateTime;
  createdAt: IsoDateTime;
}

export type PrizeAsset =
  | { kind: "native" }
  | { kind: "issued"; code: string; issuer: string };

export interface Prize {
  id: PrizeId;
  giveawayId: GiveawayId;
  /** 1-based winner position this prize belongs to. */
  position: number;
  asset: PrizeAsset;
  amount: BaseUnits;
}

export type EntryStatus = "pending" | "eligible" | "rejected";

export interface Entry {
  id: EntryId;
  giveawayId: GiveawayId;
  userId: UserId;
  status: EntryStatus;
  rejectionReason: string | null;
  createdAt: IsoDateTime;
}

export interface Draw {
  id: DrawId;
  giveawayId: GiveawayId;
  /** SHA-256 hex of the frozen, ordered entry list. */
  snapshotHash: string;
  entryCount: number;
  /** Public randomness round fixed at freeze time. */
  randomnessRound: number;
  /** Null until the beacon publishes and the draw is finalized. */
  randomnessSignature: string | null;
  frozenAt: IsoDateTime;
  finalizedAt: IsoDateTime | null;
}

export type ClaimStatus = "unclaimed" | "claimed" | "expired";

export interface Winner {
  id: WinnerId;
  drawId: DrawId;
  entryId: EntryId;
  position: number;
  claimStatus: ClaimStatus;
  claimAddress: string | null;
}

export type TransactionKind = "fund" | "freeze" | "finalize" | "claim" | "refund";
export type TransactionStatus = "pending" | "confirmed" | "failed";

export interface Transaction {
  id: TransactionId;
  giveawayId: GiveawayId;
  kind: TransactionKind;
  status: TransactionStatus;
  network: StellarNetwork;
  /** Null until the transaction has been built and signed. */
  hash: string | null;
  createdAt: IsoDateTime;
}

export type AuditAction =
  | "giveaway.created"
  | "giveaway.updated"
  | "giveaway.cancelled"
  | "entry.submitted"
  | "entry.rejected"
  | "draw.frozen"
  | "draw.finalized"
  | "prize.claimed"
  | "prize.refunded";

export interface AuditEvent {
  id: AuditEventId;
  giveawayId: GiveawayId;
  /** Null for system actions. */
  actorId: UserId | null;
  action: AuditAction;
  metadata: Readonly<Record<string, string | number | boolean | null>>;
  createdAt: IsoDateTime;
}
