import assert from "node:assert/strict";
import { test } from "node:test";
import { chain } from "@/lib/chain/config";

test("a public key in place of the operator secret disables payments instead of throwing", () => {
  Object.assign(process.env, {
    PRESSWIN_CONTRACT_ID: "CCOIQFFYBB5BEAGK442SJ37J5LQLGMFIO3FZ3D5QYFN3SRZOLL32XZAB",
    STELLAR_OPERATOR_SECRET_KEY: "GAMAI2EDM6RZNOOIGOWLVVSDZ2HHU2OKFN6XWNNXIEJRFDJ7JNOI3UYL",
    SUPABASE_SERVICE_ROLE_KEY: "test",
    NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  });
  assert.equal(chain(), null);
});
