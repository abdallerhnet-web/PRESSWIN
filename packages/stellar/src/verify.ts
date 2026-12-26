/** Recomputes a draw from public values. Runs in the browser and in Node. */

const encoder = new TextEncoder();

export async function sha256(data: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", data as BufferSource));
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/** Same derivation as contracts/presswin-core/src/draw.rs. */
export async function winnerIndex(input: {
  /** XDR of the contract's address as an ScVal. */
  contractXdr: Uint8Array;
  campaignId: Uint8Array;
  snapshotHash: Uint8Array;
  signature: Uint8Array;
  count: number;
}): Promise<number> {
  const seed = await sha256(
    concat(encoder.encode("presswin:draw:v1"), input.contractXdr, input.campaignId, input.snapshotHash, input.signature),
  );
  const n = BigInt(input.count);
  const max = 2n ** 64n - 1n;
  const limit = max - (max % n);
  for (let counter = 0; ; counter++) {
    const suffix = new Uint8Array(4);
    new DataView(suffix.buffer).setUint32(0, counter);
    const digest = await sha256(concat(seed, suffix));
    const value = new DataView(digest.buffer).getBigUint64(0);
    if (value < limit) return Number(value % n);
  }
}

/** drand publishes a compressed point; its x coordinate must match the stored one. */
export function sameSignature(compressed: Uint8Array, uncompressed: Uint8Array): boolean {
  if (compressed.length !== 48 || uncompressed.length !== 96) return false;
  return compressed.every((byte, i) => (i === 0 ? byte & 0x1f : byte) === uncompressed[i]);
}
