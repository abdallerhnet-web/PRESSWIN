import assert from "node:assert/strict";
import { test } from "node:test";
import { roundTime } from "@presswin/stellar/drand";
import { refundableAfter } from "@presswin/stellar/refund";

test("a refund opens at the deadline for the campaign's state, or never", () => {
  const c = { drawDeadline: 100, claimDeadline: 200, round: 1000 };
  assert.equal(refundableAfter({ ...c, status: "Funded" }), 100);
  assert.equal(refundableAfter({ ...c, status: "Frozen" }), roundTime(1000) + 30 * 86_400);
  assert.equal(refundableAfter({ ...c, status: "Finalized" }), 200);
  assert.equal(refundableAfter({ ...c, status: "Claimed" }), null);
  assert.equal(refundableAfter({ ...c, status: "Refunded" }), null);
});
