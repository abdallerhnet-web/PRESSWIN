import assert from "node:assert/strict";
import { test } from "node:test";
import { remaining } from "@/lib/countdown";
import { isAcceptingEntries, toUtcIso } from "@/lib/giveaway-input";

const closes = "2026-12-29T20:00:00.000Z";
const at = Date.parse(closes);

test("splits the time left into days, hours, minutes and seconds", () => {
  const now = at - ((2 * 86_400 + 3 * 3600 + 4 * 60 + 5) * 1000);
  assert.deepEqual(remaining(closes, now), { days: 2, hours: 3, minutes: 4, seconds: 5 });
  assert.deepEqual(remaining(closes, at - 1), { days: 0, hours: 0, minutes: 0, seconds: 1 });
});

test("expires exactly at the closing time and stays expired", () => {
  assert.equal(remaining(closes, at), null);
  assert.equal(remaining(closes, at + 86_400_000), null);
  assert.equal(remaining("not a date", at), null);
});

test("agrees with the server rule for when entries stop", () => {
  const campaign = { status: "open", opensAt: "2026-12-01T00:00:00Z", closesAt: closes };
  for (const now of [at - 1000, at - 1, at, at + 1]) {
    assert.equal(remaining(closes, now) !== null, isAcceptingEntries(campaign, now));
  }
});

test("the same instant written in different time zones counts down the same", () => {
  const now = at - 3_600_000;
  for (const same of ["2026-12-29T21:00:00+01:00", "2026-12-30T05:00:00+09:00", "2026-12-29T15:00:00-05:00"]) {
    assert.deepEqual(remaining(same, now), remaining(closes, now));
  }
  // What the create form sends from Lagos (UTC+1, offset -60) and from New York (offset 300).
  assert.equal(toUtcIso("2026-12-29T21:00", "-60"), closes);
  assert.equal(toUtcIso("2026-12-29T15:00", "300"), closes);
});
