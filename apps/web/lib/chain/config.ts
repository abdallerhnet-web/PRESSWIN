/** Server only. Reads secrets, so never import this from a client component. */
import { createClient } from "@supabase/supabase-js";
import { campaignClient } from "@presswin/stellar/campaign";

export const PRIZE_STROOPS = 100_000_000n; // 10 XLM
export const PRIZE_LABEL = "10 test XLM";

/** Null until the contract, operator key and service role key are all set. */
export function chain() {
  const contractId = process.env.PRESSWIN_CONTRACT_ID;
  const operatorSecret = process.env.STELLAR_OPERATOR_SECRET_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!contractId || !operatorSecret || !serviceKey || !url) return null;

  // A mistyped key (for example the public G key) must disable payments, not break pages.
  let stellar: ReturnType<typeof campaignClient>;
  try {
    stellar = campaignClient({ contractId, operatorSecret });
  } catch {
    console.error("[stellar] not set up: check PRESSWIN_CONTRACT_ID and STELLAR_OPERATOR_SECRET_KEY");
    return null;
  }

  return {
    contractId,
    // Testnet only: the network is fixed inside the library, with no setting to change it.
    stellar,
    /** Bypasses Row Level Security: check who is asking before using it. */
    db: createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } }),
  };
}

export type Chain = NonNullable<ReturnType<typeof chain>>;
