/** Language choice against a running build. */
import assert from "node:assert/strict";
import { test } from "node:test";

const app = process.env.APP_URL ?? "http://localhost:3000";
const page = async (path: string, language?: string) =>
  (await fetch(new URL(path, app), { headers: language ? { cookie: `presswin_lang=${language}` } : {} })).text();
const htmlTag = (html: string) => html.match(/<html[^>]*>/)?.[0] ?? "";

test("English is the default, with a selector listing every language", async () => {
  const html = await page("/");
  assert.match(htmlTag(html), /lang="en"/);
  assert.match(htmlTag(html), /dir="ltr"/);
  assert.match(html, /data-testid="language"/);
  for (const name of ["English", "Hausa", "Français", "简体中文", "繁體中文", "العربية"]) assert.ok(html.includes(name), name);
});

test("the saved choice is used on the next visit", async () => {
  const cases = [
    ["ha", "Ci gaba da X"], ["pcm", "Continue with X"], ["fr", "Continuer avec X"],
    ["zh-CN", "使用 X 继续"], ["zh-TW", "使用 X 繼續"], ["ar", "المتابعة باستخدام X"],
  ] as const;
  for (const [code, button] of cases) {
    const html = await page("/login", code);
    assert.ok(htmlTag(html).includes(`lang="${code}"`), code);
    assert.ok(htmlTag(html).includes(`dir="${code === "ar" ? "rtl" : "ltr"}"`), code);
    assert.ok(html.includes(button), code);
  }
  assert.match(htmlTag(await page("/", "nonsense")), /lang="en"/);
});

test("legal pages stay in English and say so", async () => {
  const html = await page("/terms", "fr");
  assert.ok(html.includes("What PRESSWIN is"));
  assert.ok(html.includes("existe qu"));
  assert.match(html, /<div lang="en" dir="ltr">/);
});
