import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { LOGIN_ERRORS } from "@/lib/auth-callback";
import { OPERATOR_LIMIT } from "@/lib/disclosure";
import { DRAW_STEPS } from "@/lib/fairness";
import { dirOf, LOCALES, toLocale, translate } from "@/lib/i18n";
import { MESSAGES } from "@/lib/i18n/messages";
import { LANGUAGES } from "@/lib/languages";
import { CATEGORIES, REQUEST_STATUS, TASK_STATUS, USER_ERRORS } from "@/lib/managed";
import { REWARD_TYPES } from "@/lib/rewards";

const root = fileURLToPath(new URL("..", import.meta.url));
const sources = ["app", "components", "lib"].flatMap((dir) =>
  readdirSync(join(root, dir), { recursive: true, encoding: "utf8" })
    .filter((file) => /\.tsx?$/.test(file) && !file.endsWith("messages.ts"))
    .map((file) => readFileSync(join(root, dir, file), "utf8")),
);
const placeholders = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(String).sort();

test("every message has all six translations with the same placeholders", () => {
  for (const [english, row] of Object.entries(MESSAGES)) {
    assert.equal(row.length, LOCALES.length - 1, english);
    for (const text of row) {
      assert.ok(text.trim(), english);
      assert.deepEqual(placeholders(text), placeholders(english), `${english} => ${text}`);
    }
  }
});

test("every message the interface and server actions can show is in the catalogue", () => {
  const shown = new Set<string>([
    OPERATOR_LIMIT,
    ...Object.values(REQUEST_STATUS).flat(),
    ...Object.values(TASK_STATUS).flat(),
    ...Object.values(CATEGORIES),
    ...USER_ERRORS,
    ...Object.values(LOGIN_ERRORS),
    ...DRAW_STEPS.flatMap((s) => [s.title, s.body]),
    ...REWARD_TYPES.flatMap((r) => [r.name, r.note]),
  ]);
  const patterns = [/\bt\(\s*"((?:[^"\\]|\\.)*)"/g, /(?:UserError|fail|setError|bad)\(\s*"((?:[^"\\]|\\.)*)"/g, /\berror: "((?:[^"\\]|\\.)*)"/g];
  for (const source of sources) {
    for (const pattern of patterns) for (const match of source.matchAll(pattern)) shown.add(match[1]!);
  }
  // Built from a constant in lib/chain/campaign.ts.
  shown.add("You already have 3 locked rewards. A slot frees when one is claimed or returned.");
  assert.ok(sources.some((s) => /MAX_ACTIVE = 3\b/.test(s)), "update the message if the limit changes");
  assert.ok(shown.size > 150, `only found ${shown.size}`);
  assert.deepEqual([...shown].filter((message) => !Object.hasOwn(MESSAGES, message)), []);
});

test("English is the default and unknown values fall back to it", () => {
  for (const value of [undefined, "", "xx", "AR", "../en"]) assert.equal(toLocale(value), "en");
  assert.equal(translate("en", "Log in"), "Log in");
  assert.equal(translate("en", "Entries: {n}", { n: 1 }), "Entries: 1");
});

test("switching language changes the text and only Arabic is right to left", () => {
  assert.deepEqual(LANGUAGES.map((l) => l.code), [...LOCALES]);
  const seen = new Set(LOCALES.map((locale) => translate(toLocale(locale), "How it works")));
  assert.equal(seen.size, LOCALES.length);
  for (const locale of LOCALES) assert.equal(dirOf(locale), locale === "ar" ? "rtl" : "ltr");
});

test("user text put into a translated sentence is not changed", () => {
  const name = "Ada $& {prize} <b>";
  assert.ok(translate("fr", "By {name}", { name }).includes(name));
});
