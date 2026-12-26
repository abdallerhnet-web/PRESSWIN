import assert from "node:assert/strict";
import { test } from "node:test";
import { isAcceptingEntries, isUuid, parseGiveaway, toUtcIso, type GiveawayFields } from "../lib/giveaway-input";

const now = Date.parse("2026-12-26T12:00:00Z");
const good: GiveawayFields = {
  title: "  Holiday giveaway ", description: "", prize: "A shirt", prizeType: "physical",
  closesAt: "2026-12-27T13:00", tzOffset: "-60",
};

test("local closing time is converted to UTC", () => {
  assert.equal(toUtcIso("2026-12-27T13:00", "-60"), "2026-12-27T12:00:00.000Z");
  assert.equal(toUtcIso("2026-12-27T13:00", "300"), "2026-12-27T18:00:00.000Z");
  for (const [local, offset] of [["2026-02-31T10:00", "0"], ["soon", "0"], ["2026-12-27T13:00", ""], ["2026-12-27T13:00", "9999"]]) {
    assert.equal(toUtcIso(local!, offset!), null);
  }
});

test("valid input is trimmed", () => {
  const parsed = parseGiveaway(good, now);
  assert.ok(parsed.ok);
  assert.equal(parsed.value.title, "Holiday giveaway");
});

test("invalid input is refused", () => {
  for (const bad of [
    { title: "ab" }, { title: "x".repeat(121) }, { description: "x".repeat(5001) }, { prize: "  " },
    { prize: "x".repeat(501) }, { prizeType: "cash" }, { closesAt: "" }, { closesAt: "2026-12-26T12:00" },
  ]) {
    assert.equal(parseGiveaway({ ...good, ...bad }, now).ok, false, JSON.stringify(bad).slice(0, 40));
  }
});

test("entries are accepted only while open", () => {
  const g = { status: "open", opensAt: "2026-12-26T11:00:00Z", closesAt: "2026-12-26T13:00:00Z" };
  assert.ok(isAcceptingEntries(g, now));
  assert.ok(!isAcceptingEntries(g, Date.parse(g.closesAt)));
  assert.ok(!isAcceptingEntries({ ...g, status: "frozen" }, now));
  assert.ok(!isUuid("example"));
});
