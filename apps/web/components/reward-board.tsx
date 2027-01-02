import Link from "next/link";
import { rewardBoard } from "@/lib/reward-board";
import { getT } from "@/lib/i18n/server";

/** The page's focal point: a receipt showing where each test reward is. */
export async function RewardBoard() {
  const t = await getT();
  const rows = await rewardBoard();
  return (
    <section className="slip text-start" aria-labelledby="board">
      <h2 id="board" className="font-display text-xl font-semibold">{t("Where the rewards are")}</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm">{t("No locked reward to show right now. A campaign appears here only after its lock is recorded on Stellar.")}</p>
      ) : (
        <ul className="mt-2">
          {rows.map((row) => (
            <li key={row.id} className="border-t border-dashed border-muted py-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-display text-2xl font-semibold tracking-tight">{t(row.amount)}</p>
                <span className="stamp">{t(row.state)}</span>
              </div>
              <p dir="auto" className="mt-1 break-words font-semibold">{row.title}</p>
              <p className="mt-1 flex flex-wrap gap-x-6 text-sm font-semibold">
                <a className="flex min-h-11 items-center underline" href={`https://stellar.expert/explorer/testnet/tx/${row.tx}`}>{t("Check it on Stellar")}</a>
                <Link className="flex min-h-11 items-center underline" href={`/giveaway/${encodeURIComponent(row.id)}`}>{t(row.open ? "Enter this draw" : "See the result")}</Link>
              </p>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 border-t border-dashed border-muted pt-3">
        <p className="text-sm">{t("Testnet XLM funded by PRESSWIN. It has no real value.")}</p>
      </div>
    </section>
  );
}
