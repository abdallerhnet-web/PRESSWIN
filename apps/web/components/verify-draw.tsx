"use client";

import { useState } from "react";
import { useT } from "@/components/i18n-provider";
import { buttonVariants } from "@/components/ui/button";
import type { Msg } from "@/lib/i18n";

interface Props {
  giveawayId: string;
  contractId: string;
  campaignId: string;
  rules: string;
  entries: string[];
}

type Check = { label: Msg; n?: number; ok: boolean };

/**
 * Reads the campaign straight from Stellar and the random number straight from
 * drand, then recomputes the result in this browser.
 */
export function VerifyDraw({ giveawayId, contractId, campaignId, rules, entries }: Props) {
  const t = useT();
  const [checks, setChecks] = useState<Check[] | null>(null);
  const [message, setMessage] = useState<Msg | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    setMessage(null);
    setChecks(null);
    try {
      const [sdk, verify, drand] = await Promise.all([
        import("@stellar/stellar-sdk"),
        import("@presswin/stellar/verify"),
        import("@presswin/stellar/drand"),
      ]);
      const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
      const bytes = (h: string) => Uint8Array.from(h.match(/../g) ?? [], (p) => parseInt(p, 16));
      const text = (s: string) => new TextEncoder().encode(s);

      const server = new sdk.rpc.Server("https://soroban-testnet.stellar.org");
      // Reading needs no real account, so a random one stands in.
      const tx = new sdk.TransactionBuilder(new sdk.Account(sdk.Keypair.random().publicKey(), "0"), {
        fee: sdk.BASE_FEE,
        networkPassphrase: sdk.Networks.TESTNET,
      })
        .addOperation(new sdk.Contract(contractId).call("get", sdk.nativeToScVal(bytes(campaignId), { type: "bytes" })))
        .setTimeout(30)
        .build();
      const simulated = await server.simulateTransaction(tx);
      if (!sdk.rpc.Api.isSimulationSuccess(simulated) || !simulated.result) throw new Error("no campaign");
      const c = sdk.scValToNative(simulated.result.retval) as Record<string, unknown>;
      if (c.winner_index == null) {
        setMessage("The draw has not happened yet.");
        return;
      }
      const signature = new Uint8Array(c.signature as Uint8Array);
      const snapshot = hex(new Uint8Array(c.snapshot_hash as Uint8Array));
      const count = Number(c.entry_count);

      const entryHash = hex(await verify.sha256(text(["presswin:snapshot:v1", giveawayId, ...[...entries].sort()].join("\n"))));
      const response = await fetch(`https://api.drand.sh/${drand.DRAND.chain}/public/${Number(c.round)}`);
      if (!response.ok) throw new Error("drand unavailable");
      const published = (await response.json()) as { signature: string };
      const index = await verify.winnerIndex({
        contractXdr: new Uint8Array(new sdk.Address(contractId).toScVal().toXDR()),
        campaignId: bytes(campaignId),
        snapshotHash: bytes(snapshot),
        signature,
        count,
      });

      setChecks([
        { label: "Rules match the hash locked on Stellar", ok: hex(await verify.sha256(text(rules))) === hex(new Uint8Array(c.rules_hash as Uint8Array)) },
        { label: "Entry list ({n}) matches the frozen hash", n: count, ok: entries.length === count && entryHash === snapshot },
        { label: "Random number matches drand round {n}", n: Number(c.round), ok: verify.sameSignature(bytes(published.signature), signature) },
        { label: "Recomputed winner is entry #{n}, as on Stellar", n: index + 1, ok: index === Number(c.winner_index) },
      ]);
    } catch {
      setMessage("Could not reach Stellar or drand. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <button type="button" className={buttonVariants()} disabled={busy} onClick={run}>
        {t(busy ? "Checking…" : "Verify this draw")}
      </button>
      {message && <p role="status" className="mt-3 text-sm">{t(message)}</p>}
      {checks && (
        <ul role="status" className="mt-4 space-y-2 text-sm">
          {checks.map((check) => (
            <li key={check.label} className={check.ok ? "text-foreground" : "text-foreground font-semibold"}>
              {`${check.ok ? "✓" : `✗ ${t("Failed:")}`} ${t(check.label, { n: check.n ?? "" })}`}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-sm text-muted">
        {t("These checks run in your browser, with code served by PRESSWIN. The drand signature itself was verified on-chain by the contract in the draw transaction. PRESSWIN builds the entry list; this cannot show that it was complete.")}
      </p>
    </div>
  );
}
