/** drand quicknet: the public randomness beacon the contract verifies. */
import { bls12_381 } from "@noble/curves/bls12-381";

export const DRAND = {
  chain: "52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971",
  genesis: 1_692_803_367,
  period: 3,
} as const;

export const roundTime = (round: number) => DRAND.genesis + (round - 1) * DRAND.period;

/** First round published at or after `time` (Unix seconds). */
export const roundAt = (time: number) => Math.ceil((time - DRAND.genesis) / DRAND.period) + 1;

/** The round's signature, uncompressed (96 bytes) as the contract expects it. */
export async function fetchSignature(round: number): Promise<Uint8Array> {
  const response = await fetch(`https://api.drand.sh/${DRAND.chain}/public/${round}`, { cache: "no-store" });
  if (!response.ok) throw new Error(`drand ${response.status}`);
  const { signature } = (await response.json()) as { signature: string };
  return bls12_381.G1.ProjectivePoint.fromHex(signature).toRawBytes(false);
}
