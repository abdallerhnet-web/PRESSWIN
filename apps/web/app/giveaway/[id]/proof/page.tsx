import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { VerifyDraw } from "@/components/verify-draw";
import { entryIds } from "@/lib/chain/campaign";
import { chain } from "@/lib/chain/config";
import { OPERATOR_LIMIT } from "@/lib/disclosure";
import { getGiveaway } from "@/lib/giveaways";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("Campaign proof") };
}
export const dynamic = "force-dynamic";

const EXPLORER = "https://stellar.expert/explorer/testnet";

export default async function ProofPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const giveaway = await getGiveaway(id);
  const c = chain();
  if (!giveaway?.campaignId || !c) notFound();

  const { data } = await c.db.from("campaign_chain").select("*").eq("giveaway_id", giveaway.id).maybeSingle();
  if (!data) notFound();
  // Entry ids are random identifiers and name nobody. Published once frozen.
  const frozen = ["frozen", "drawn", "completed"].includes(giveaway.status);
  const entries = frozen ? [...(await entryIds(c, giveaway.id))].sort() : [];
  // Everything verify-draw.mjs needs, so anyone can check the draw without this site.
  const evidence = JSON.stringify({ format: "presswin:evidence:v1", giveawayId: giveaway.id, contractId: data.contract_id, campaignId: giveaway.campaignId, rules: data.rules_text, entries }, null, 2);
  const steps = [
    ["Prize locked", data.fund_tx],
    ["Entries frozen", data.freeze_tx],
    ["Winner drawn", data.draw_tx],
    ["Prize paid", data.claim_tx],
    ["Reward returned", data.refund_tx],
  ] as const;

  const t = await getT();

  return (
    <PageShell title={t("Campaign proof")} intro={giveaway.title}>
      <div className="max-w-lg space-y-4 break-words">
        <Card>
          <p className="font-semibold">{t("Stellar testnet records")}</p>
          <p className="mt-2 text-sm text-muted">{t("These cover only the 10 test XLM demo reward funded by PRESSWIN. Nothing the organizer advertises is deposited or verified.")}</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><a className="underline" href={`${EXPLORER}/contract/${data.contract_id}`}>{t("Contract")}</a></li>
            {steps.map(([label, tx]) => (
              <li key={label}>{tx ? <a className="underline" href={`${EXPLORER}/tx/${tx}`}>{t(label)}</a> : <span className="text-muted">{t("{label}: not recorded", { label: t(label) })}</span>}</li>
            ))}
          </ul>
        </Card>
        <Card className="text-sm">
          <p className="font-semibold">{t("Known security limitation")}</p>
          <p className="mt-2 text-muted">{t(OPERATOR_LIMIT)}</p>
        </Card>
        {frozen && (
          <Card>
            <VerifyDraw giveawayId={giveaway.id} contractId={data.contract_id} campaignId={giveaway.campaignId} rules={data.rules_text} entries={entries} />
            <p className="mt-4 text-sm">
              <a className="underline" download={`presswin-evidence-${giveaway.id}.json`} href={`data:application/json;charset=utf-8,${encodeURIComponent(evidence)}`}>
                {t("Download evidence")}
              </a>
              <span className="mt-1 block text-muted">{t("Save it to check the draw yourself, without this website.")}</span>
            </p>
          </Card>
        )}
        <Card className="text-xs">
          <details>
            <summary className="text-sm">{t("Committed rules")}</summary>
            <pre dir="ltr" lang="en" className="mt-3 whitespace-pre-wrap">{data.rules_text}</pre>
          </details>
          <details className="mt-3">
            <summary className="text-sm">{t("Entry list ({n})", { n: entries.length })}</summary>
            <ol dir="ltr" className="mt-3 list-decimal ps-6 font-mono">{entries.map((e) => <li key={e}>{e}</li>)}</ol>
          </details>
        </Card>
        <ButtonLink href={`/giveaway/${id}`} variant="outline">{t("Back to campaign")}</ButtonLink>
      </div>
    </PageShell>
  );
}
