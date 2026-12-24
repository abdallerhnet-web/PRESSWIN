import assert from "node:assert/strict";
import { test } from "node:test";
import type { EntryId, GiveawayId } from "@presswin/shared";
import { createSnapshot } from "../src/snapshot";

const g = "g1" as GiveawayId;
const ids = (...v: string[]) => v as EntryId[];

test("order of input does not change the hash", async () => {
  const a = await createSnapshot(g, ids("b", "a", "c"));
  const b = await createSnapshot(g, ids("c", "b", "a"));
  assert.equal(a.hash, b.hash);
  assert.equal(a.entryCount, 3);
});

test("adding an entry or changing the giveaway changes the hash", async () => {
  const base = await createSnapshot(g, ids("a"));
  assert.notEqual(base.hash, (await createSnapshot(g, ids("a", "b"))).hash);
  assert.notEqual(base.hash, (await createSnapshot("g2" as GiveawayId, ids("a"))).hash);
});

test("rejects empty, duplicate and ambiguous input", async () => {
  await assert.rejects(createSnapshot(g, []));
  await assert.rejects(createSnapshot(g, ids("a", "a")));
  await assert.rejects(createSnapshot(g, ids("a\nb")));
});
