"use client";

import { useState, useTransition } from "react";
import { prepareClaimAction, submitClaimAction } from "@/app/giveaway/[id]/chain-actions";
import { buttonVariants } from "@/components/ui/button";
import { OPERATOR_LIMIT } from "@/lib/disclosure";

const field = "mt-1 w-full rounded-lg border border-white/20 bg-transparent p-3 font-mono text-xs";

/** The winner proves they own a wallet by signing the claim with it. */
export function ClaimPrize({ giveawayId, prize }: { giveawayId: string; prize: string }) {
  const [wallet, setWallet] = useState("");
  const [xdr, setXdr] = useState<string | null>(null);
  const [signed, setSigned] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  const send = async (envelope: string) => {
    const result = await submitClaimAction(giveawayId, wallet, envelope);
    setError(result.error);
    if (result.done) setDone(true);
  };

  const prepare = () =>
    start(async () => {
      const result = await prepareClaimAction(giveawayId, wallet.trim());
      setError(result.error);
      if (result.done) setDone(true);
      if (result.xdr) {
        setWallet(wallet.trim());
        setXdr(result.xdr);
      }
    });

  const signWithAlbedo = async () => {
    setError(null);
    try {
      // Opens the wallet's own window. The secret key never reaches PRESSWIN.
      const { default: albedo } = await import("@albedo-link/intent");
      const result = await albedo.tx({ xdr: xdr!, network: "testnet", pubkey: wallet });
      start(() => send(result.signed_envelope_xdr));
    } catch {
      setError("Albedo did not sign. Try again, or sign with another wallet below.");
    }
  };

  if (done) return <p role="status" className="font-semibold text-accent">{`${prize} sent to your wallet.`}</p>;

  return (
    <div>
      <p className="font-semibold text-accent">You won. Claim within 7 days of the draw.</p>
      <p className="mt-2 text-xs text-muted">{OPERATOR_LIMIT}</p>
      {!xdr ? (
        <>
          <label className="mt-3 block text-sm">
            Your Stellar testnet address
            <input className={field} value={wallet} onChange={(e) => setWallet(e.target.value)} placeholder="G…" autoCapitalize="characters" autoCorrect="off" />
          </label>
          <p className="mt-2 text-xs text-muted">Use a wallet you already control. It needs a little test XLM to pay the network fee.</p>
          <button type="button" className={`${buttonVariants()} mt-3`} disabled={pending || !wallet} onClick={prepare}>
            {pending ? "Preparing…" : "Continue"}
          </button>
        </>
      ) : (
        <>
          <p className="mt-3 text-sm">{`You are signing a claim of ${prize} to ${wallet.slice(0, 6)}…${wallet.slice(-6)} on Stellar testnet. It expires in about 10 minutes.`}</p>
          <button type="button" className={`${buttonVariants()} mt-3`} disabled={pending} onClick={signWithAlbedo}>
            {pending ? "Sending…" : "Sign with Albedo"}
          </button>
          <details className="mt-4 text-sm">
            <summary>Use another wallet</summary>
            <label className="mt-3 block">
              1. Copy this and sign it in your wallet
              <textarea className={field} readOnly rows={4} value={xdr} onFocus={(e) => e.target.select()} />
            </label>
            <label className="mt-3 block">
              2. Paste the signed result
              <textarea className={field} rows={4} value={signed} onChange={(e) => setSigned(e.target.value)} />
            </label>
            <button type="button" className={`${buttonVariants()} mt-3`} disabled={pending || !signed} onClick={() => start(() => send(signed))}>
              Send signed claim
            </button>
          </details>
          <button type="button" className="mt-4 block text-xs underline" onClick={() => { setXdr(null); setSigned(""); setError(null); }}>
            Start again
          </button>
        </>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-red-400">{error}</p>}
    </div>
  );
}
