"use client";

import { useState, useTransition } from "react";
import { prepareClaimAction, submitClaimAction } from "@/app/giveaway/[id]/chain-actions";
import { useT } from "@/components/i18n-provider";
import { buttonVariants } from "@/components/ui/button";
import type { Msg } from "@/lib/i18n";
import { OPERATOR_LIMIT } from "@/lib/disclosure";

const field = "mt-1 w-full rounded-lg border border-muted bg-transparent p-3 text-sm";

/** The winner proves they own a wallet by signing the claim with it. */
export function ClaimPrize({ giveawayId, prize }: { giveawayId: string; prize: string }) {
  const t = useT();
  const [wallet, setWallet] = useState("");
  const [xdr, setXdr] = useState<string | null>(null);
  const [signed, setSigned] = useState("");
  const [error, setError] = useState<string | null>(null);
  const prizeText = t(prize as Msg);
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

  if (done) return <p role="status" className="font-semibold text-foreground">{t("{prize} sent to your wallet.", { prize: prizeText })}</p>;

  return (
    <div>
      <p className="font-semibold text-foreground">{t("You won. Claim within 7 days of the draw.")}</p>
      <p className="mt-2 text-sm text-muted">{t(OPERATOR_LIMIT)}</p>
      {!xdr ? (
        <>
          <label className="mt-3 block text-sm">
            {t("Your Stellar testnet address")}
            <input dir="ltr" className={field} value={wallet} onChange={(e) => setWallet(e.target.value)} placeholder="G…" autoCapitalize="characters" autoCorrect="off" />
          </label>
          <p className="mt-2 text-sm text-muted">{t("Use a wallet you already control. It needs a little test XLM to pay the network fee.")}</p>
          <button type="button" className={`${buttonVariants()} mt-3`} disabled={pending || !wallet} onClick={prepare}>
            {t(pending ? "Preparing…" : "Continue")}
          </button>
        </>
      ) : (
        <>
          <p className="mt-3 text-sm">{t("You are signing a claim of {prize} to {wallet} on Stellar testnet. It expires in about 10 minutes.", {
            prize: prizeText,
            wallet: `${wallet.slice(0, 6)}…${wallet.slice(-6)}`,
          })}</p>
          <button type="button" className={`${buttonVariants()} mt-3`} disabled={pending} onClick={signWithAlbedo}>
            {t(pending ? "Sending…" : "Sign with Albedo")}
          </button>
          <details className="mt-4 text-sm">
            <summary>{t("Use another wallet")}</summary>
            <label className="mt-3 block">
              {t("1. Copy this and sign it in your wallet")}
              <textarea dir="ltr" className={field} readOnly rows={4} value={xdr} onFocus={(e) => e.target.select()} />
            </label>
            <label className="mt-3 block">
              {t("2. Paste the signed result")}
              <textarea dir="ltr" className={field} rows={4} value={signed} onChange={(e) => setSigned(e.target.value)} />
            </label>
            <button type="button" className={`${buttonVariants()} mt-3`} disabled={pending || !signed} onClick={() => start(() => send(signed))}>
              {t("Send signed claim")}
            </button>
          </details>
          <button type="button" className="mt-4 block text-sm underline" onClick={() => { setXdr(null); setSigned(""); setError(null); }}>
            {t("Start again")}
          </button>
        </>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-foreground font-semibold">{t(error as Msg)}</p>}
    </div>
  );
}
