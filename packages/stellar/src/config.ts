import type { StellarNetwork } from "@presswin/shared";

export interface NetworkConfig {
  network: StellarNetwork;
  passphrase: string;
}

export const NETWORKS: Readonly<Record<StellarNetwork, NetworkConfig>> = {
  testnet: { network: "testnet", passphrase: "Test SDF Network ; September 2015" },
  mainnet: { network: "mainnet", passphrase: "Public Global Stellar Network ; September 2015" },
};

/** Defaults to testnet. Unknown values throw rather than silently picking a network. */
export function parseNetwork(value: string | undefined): StellarNetwork {
  if (value === undefined || value === "") return "testnet";
  if (value === "testnet" || value === "mainnet") return value;
  throw new Error(`Unknown Stellar network: ${value}`);
}
