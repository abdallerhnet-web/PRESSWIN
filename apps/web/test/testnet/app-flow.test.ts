/**
 * The built app, driven in a real browser against a local Supabase and a contract
 * on Stellar testnet. Real transactions and real drand rounds. Run by
 * scripts/app-testnet.sh. Not covered: the X login screen and the Albedo window;
 * test users are given X identities and the claim is signed with a test key
 * through the "Use another wallet" path.
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { test } from "node:test";
import { Keypair, TransactionBuilder } from "@stellar/stellar-sdk";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { MESSAGES } from "../../lib/i18n/messages";
import { linkXIdentity, makeAdmin } from "../../../../packages/database/test/support";

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}

const app = env("APP_URL");
// Installed outside the workspace by CI, so the app gains no dependency.
const { chromium } = createRequire(join(env("PLAYWRIGHT_DIR"), "package.json"))("playwright-core");
const admin = createClient(env("API_URL"), env("SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
const winnerWallet = Keypair.fromSecret(env("WINNER_SECRET"));
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
const explorer = "https://stellar.expert/explorer/testnet";

async function balance(address: string): Promise<number> {
  const response = await fetch(`https://horizon-testnet.stellar.org/accounts/${address}`);
  const account = (await response.json()) as { balances: { asset_type: string; balance: string }[] };
  return Number(account.balances.find((b) => b.asset_type === "native")!.balance);
}

/** A separate browser profile, signed in as a new X-linked user when a handle is given. */
async function person(browser: any, handle?: string, timezoneId = "UTC") {
  const context = await browser.newContext({ timezoneId });
  let userId: string | null = null;
  if (handle) {
    const jar = new Map<string, string>();
    const supabase = createServerClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("NEXT_PUBLIC_SUPABASE_ANON_KEY"), {
      cookies: {
        getAll: () => [...jar].map(([name, value]) => ({ name, value })),
        setAll: (list: { name: string; value: string }[]) => {
          for (const { name, value } of list) jar.set(name, value);
        },
      },
    });
    const { data, error } = await supabase.auth.signUp({ email: `${handle}@example.com`, password: "correct-horse-battery" });
    assert.ifError(error);
    userId = data.user!.id;
    linkXIdentity(userId, `${handle}_id`, handle, "Demo user - test data");
    await context.addCookies([...jar].map(([name, value]) => ({ name, value, url: app })));
  }
  const page = await context.newPage();
  page.setDefaultTimeout(90_000);
  const open = (path: string) => page.goto(new URL(path, app).href, { waitUntil: "networkidle" });
  return { page, open, userId };
}

/**
 * Every page in every language at phone and desktop width: right status and direction,
 * nothing wider than the screen, no console or hydration errors, no interface text left
 * in English, and no broken internal link.
 */
async function audit(visits: [Awaited<ReturnType<typeof person>>, string[]][]) {
  const locales = ["en", "ha", "pcm", "fr", "zh-CN", "zh-TW", "ar"];
  const catalogue = MESSAGES as unknown as Record<string, readonly string[]>;
  const problems: string[] = [];
  const links = new Set<string>();
  let loads = 0;
  for (const [who, routes] of visits) {
    let where = "";
    const onConsole = (m: any) => {
      // The test users' profile picture is a made-up address on X's image server.
      const from: string = m.location().url ?? "";
      if (from.startsWith("https://pbs.twimg.com/a.jpg")) return;
      if (m.type() === "error" && !where.includes("/no-such-page")) problems.push(`${where}: console ${m.text().slice(0, 200)} ${from}`);
    };
    const onError = (e: Error) => problems.push(`${where}: script error ${e.message.slice(0, 200)}`);
    who.page.on("console", onConsole);
    who.page.on("pageerror", onError);
    for (const [index, language] of locales.entries()) {
      await who.page.context().addCookies([{ name: "presswin_lang", value: language, url: app }]);
      for (const route of routes) {
        where = `${language} ${route}`;
        await who.page.setViewportSize({ width: 360, height: 800 });
        const response = await who.open(route);
        loads++;
        const expected = route === "/no-such-page" ? 404 : 200;
        if (response.status() !== expected) problems.push(`${where}: status ${response.status()}`);
        const html = who.page.locator("html");
        if ((await html.getAttribute("lang")) !== language) problems.push(`${where}: wrong lang`);
        if ((await html.getAttribute("dir")) !== (language === "ar" ? "rtl" : "ltr")) problems.push(`${where}: wrong direction`);
        for (const width of [360, 1280]) {
          await who.page.setViewportSize({ width, height: 800 });
          const extra = await who.page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth");
          if (extra > 1) problems.push(`${where}: ${extra}px wider than a ${width}px screen`);
        }
        const texts: string[] = await who.page.evaluate(`(() => {
          const out = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          while (walk.nextNode()) {
            const node = walk.currentNode;
            if (!node.parentElement.closest('[lang="en"], option, script, style, next-route-announcer')) out.push(node.textContent.trim());
          }
          return out.filter(Boolean);
        })()`);
        if (language !== "en") {
          for (const text of texts) {
            const translated = Object.hasOwn(catalogue, text) ? catalogue[text]![index - 1] : text;
            if (translated !== text) problems.push(`${where}: left in English: ${text}`);
          }
        }
        for (const href of await who.page.locator('a[href^="/"]').evaluateAll((all: any[]) => all.map((a) => a.getAttribute("href")))) {
          links.add(href);
        }
      }
    }
    who.page.off("console", onConsole);
    who.page.off("pageerror", onError);
    await who.page.context().addCookies([{ name: "presswin_lang", value: "en", url: app }]);
  }
  const signedIn = visits[1]![0];
  for (const href of links) {
    const response = await signedIn.page.request.get(new URL(href, app).href);
    if (response.status() >= 400) problems.push(`broken link ${href}: ${response.status()}`);
  }
  for (const problem of problems) console.log(`PROBLEM ${problem}`);
  console.log(`AUDIT ${loads} page loads in 7 languages at 360 and 1280 px, ${links.size} links, ${problems.length} problems`);
  assert.deepEqual(problems, []);
}

const sees = (page: any, text: string | RegExp) => page.getByText(text).first().waitFor();

/** Presses an organizer button until the database shows the step happened. */
async function step(who: Awaited<ReturnType<typeof person>>, path: string, button: RegExp, done: () => Promise<boolean>) {
  for (let attempt = 1; attempt <= 6; attempt++) {
    await who.open(path);
    await who.page.getByRole("button", { name: button }).click();
    for (let i = 0; i < 45; i++) {
      await sleep(2000);
      if (await done()) return;
      const alerts: string[] = await who.page.locator('form [role="alert"]').allInnerTexts();
      if (alerts.length) {
        console.log(`RETRY attempt ${attempt}: ${alerts.join(" ")}`);
        break;
      }
    }
    await sleep(15_000);
  }
  throw new Error(`Step never completed: ${button}`);
}

test("publish, lock, enter, freeze, draw, claim and verify", { timeout: 20 * 60_000 }, async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const run = randomUUID().slice(0, 8);
    const organizer = await person(browser, `demo_creator_${run}`);
    const players = [await person(browser, `demo_one_${run}`), await person(browser, `demo_two_${run}`)];
    makeAdmin(organizer.userId!);
    const visitor = await person(browser);

    // Publish through the real form. The field has minute precision.
    const publish = async (title: string, closing: string): Promise<string> => {
      await organizer.open("/create");
      await organizer.page.locator('input[name="title"]').fill(title);
      await organizer.page.locator('input[name="prize"]').fill("Demo prize (test data)");
      await organizer.page.locator('input[name="closesAt"]').fill(closing);
      await organizer.page.getByRole("button", { name: "Publish campaign" }).click();
      await organizer.page.waitForURL(/\/giveaway\/[0-9a-f-]{36}$/);
      return new URL(organizer.page.url()).pathname;
    };
    const closing = new Date(Date.now() + 260_000).toISOString().slice(0, 16);
    const path = await publish(`DEMO test campaign ${run}`, closing);
    const id = path.split("/").pop()!;

    const giveaway = async () =>
      (await admin.from("giveaways").select("status, stellar_campaign_id").eq("id", id).single()).data!;
    const record = async () => (await admin.from("campaign_chain").select("*").eq("giveaway_id", id).maybeSingle()).data;

    await visitor.open(path);
    await sees(visitor.page, "Entries open once the prize is locked.");
    assert.equal(await visitor.page.getByRole("button", { name: "Lock 10 test XLM" }).count(), 0);

    // Admin edit before the lock; everyone else is refused.
    assert.equal((await players[0]!.page.request.get(new URL(`${path}/edit`, app).href)).status(), 404);
    await organizer.open(`${path}/edit`);
    await organizer.page.locator('textarea[name="description"]').fill("Rules: one entry each. Eligibility: anyone with X.");
    await organizer.page.getByRole("button", { name: "Save changes" }).click();
    await organizer.page.waitForURL(new RegExp(`${path}$`));
    await sees(organizer.page, "Rules: one entry each.");

    // Lock.
    await step(organizer, path, /Lock 10 test XLM/, async () => Boolean((await giveaway()).stellar_campaign_id));
    const fundTx = (await record())!.fund_tx;
    assert.ok(fundTx);
    // Locked rules cannot be edited.
    assert.equal((await organizer.page.request.get(new URL(`${path}/edit`, app).href)).status(), 404);

    // A lock that reached Stellar but was only half recorded is finished, not paid twice.
    assert.ifError((await admin.from("giveaways").update({ stellar_campaign_id: null }).eq("id", id)).error);
    await step(organizer, path, /Lock 10 test XLM/, async () => Boolean((await giveaway()).stellar_campaign_id));
    assert.equal((await record())!.fund_tx, fundTx);

    // Enter. Each player is shown their own entry ID.
    const entryIdOf = new Map<string, string>();
    for (const player of players) {
      await player.open(path);
      await player.page.getByRole("button", { name: "Enter campaign" }).click();
      await sees(player.page, "You are entered.");
      const shown = (await player.page.getByTestId("entry-id").innerText()).trim();
      const row = await admin.from("entries").select("id").eq("giveaway_id", id).eq("user_id", player.userId!).single();
      assert.equal(shown, row.data!.id);
      entryIdOf.set(player.userId!, shown);
    }
    assert.equal(await visitor.page.getByTestId("entry-id").count(), 0);
    await organizer.open(`/dashboard/${id}`);
    await sees(organizer.page, `@demo_one_${run}`);
    await sees(organizer.page, `@demo_two_${run}`);

    // The countdown follows the closing timestamp, ticks, and ignores the viewer's time zone.
    const closesAt = Date.parse(`${closing}:00Z`);
    const secondsLeft = async (page: any) => {
      const [d = 0, h = 0, m = 0, s = 0] = (await page.getByTestId("countdown").locator("dd").allInnerTexts()).map(Number);
      return d * 86_400 + h * 3600 + m * 60 + s;
    };
    const reader = await person(browser, undefined, "Asia/Tokyo");
    await reader.page.setViewportSize({ width: 390, height: 844 });
    await reader.open(path);
    await visitor.open(path);
    const first = await secondsLeft(visitor.page);
    await sleep(2500);
    const second = await secondsLeft(visitor.page);
    assert.ok(second < first && first - second <= 4, `countdown went ${first} to ${second}`);
    for (const page of [visitor.page, reader.page]) {
      const expected = (closesAt - Date.now()) / 1000;
      assert.ok(Math.abs((await secondsLeft(page)) - expected) <= 3, "countdown does not match the closing time");
    }
    console.log(`COUNTDOWN ticking, ${second}s left, same in UTC and Tokyo`);
    const shots = process.env.SHOTS_DIR;
    const shot = async (page: any, name: string) => {
      if (shots) await page.screenshot({ path: join(shots, `${name}.jpg`), type: "jpeg", quality: 55, fullPage: true });
    };
    await shot(reader.page, "countdown");

    // Switching language: right to left, remembered, and the organizer's words stay as written.
    await reader.page.getByTestId("language").selectOption("ar");
    await reader.page.locator('html[dir="rtl"][lang="ar"]').waitFor();
    await reader.open(path);
    assert.equal(await reader.page.locator("html").getAttribute("dir"), "rtl");
    assert.equal(await reader.page.getByTestId("language").inputValue(), "ar");
    await sees(reader.page, `DEMO test campaign ${run}`);
    await sees(reader.page, "Demo prize (test data)");
    await shot(reader.page, "arabic");
    await reader.page.getByTestId("language").selectOption("zh-TW");
    await reader.page.locator('html[dir="ltr"][lang="zh-TW"]').waitFor();
    await shot(reader.page, "chinese");
    await reader.page.getByTestId("language").selectOption("en");
    await reader.page.locator('html[lang="en"]').waitFor();
    console.log("LANGUAGE switched to Arabic and Traditional Chinese, remembered after reload");

    // Freeze after closing, allowing for ledger time.
    await sleep(Math.max(0, closesAt + 15_000 - Date.now()));
    // The page left open since before the deadline says CLOSED without a manual reload.
    await visitor.page.getByTestId("countdown").getByText("CLOSED").waitFor({ timeout: 5_000 });
    assert.equal(await visitor.page.getByTestId("countdown").locator("dd").count(), 0);
    console.log("COUNTDOWN reached CLOSED on an open page");
    await step(organizer, path, /Freeze entries|Draw the winner/, async () => Boolean((await record())!.freeze_tx));

    // Draw once the committed drand round is public.
    await sleep(135_000);
    await step(organizer, path, /Draw the winner/, async () => (await giveaway()).status === "drawn");

    const draw = (await admin.from("draws").select("winner_entry_id").eq("giveaway_id", id).single()).data!;
    const entry = (await admin.from("entries").select("user_id").eq("id", draw.winner_entry_id).single()).data!;
    const winner = players.find((p) => p.userId === entry.user_id)!;
    const loser = players.find((p) => p !== winner)!;
    await loser.open(path);
    await sees(loser.page, "The draw is over. You did not win.");
    assert.equal(await loser.page.locator('input[placeholder="G…"]').count(), 0);

    // Claim: an unsigned transaction is refused, the signed one pays.
    const before = await balance(winnerWallet.publicKey());
    await winner.open(path);
    await winner.page.locator('input[placeholder="G…"]').fill(winnerWallet.publicKey());
    await winner.page.getByRole("button", { name: "Continue" }).click();
    await winner.page.getByText("Use another wallet").click();
    const unsigned = await winner.page.locator("textarea[readonly]").inputValue();
    const paste = winner.page.locator("textarea:not([readonly])");
    await paste.fill(unsigned);
    await winner.page.getByRole("button", { name: "Send signed claim" }).click();
    await sees(winner.page, "Stellar did not complete that.");
    const claim = TransactionBuilder.fromXDR(unsigned, "Test SDF Network ; September 2015");
    claim.sign(winnerWallet);
    await paste.fill(claim.toXDR());
    await winner.page.getByRole("button", { name: "Send signed claim" }).click();
    await sees(winner.page, /sent to your wallet|You won and claimed the prize/);
    await winner.open(path);
    await sees(winner.page, "You won and claimed the prize.");
    assert.equal((await giveaway()).status, "completed");
    // Ten XLM arrived; the winner paid the network fee.
    const gained = (await balance(winnerWallet.publicKey())) - before;
    assert.ok(gained > 9 && gained <= 10, `winner gained ${gained}`);

    // Anyone, signed out, can check the result.
    await visitor.open(`${path}/proof`);
    for (const label of ["Prize locked", "Entries frozen", "Winner drawn", "Prize paid"]) {
      await visitor.page.getByRole("link", { name: label }).waitFor();
    }
    await visitor.page.getByRole("button", { name: "Verify this draw" }).click();
    const checks = visitor.page.locator('ul[role="status"] li');
    await checks.nth(3).waitFor();
    const results: string[] = await checks.allInnerTexts();
    for (const line of results) console.log(`CHECK ${line}`);
    assert.equal(results.length, 4);
    assert.ok(results.every((line) => line.startsWith("✓")), results.join(" | "));

    // Save the published evidence for the independent verifier.
    const [download] = await Promise.all([
      visitor.page.waitForEvent("download"),
      visitor.page.getByRole("link", { name: "Download evidence" }).click(),
    ]);
    await download.saveAs(env("EVIDENCE_PATH"));
    const evidence = JSON.parse(readFileSync(env("EVIDENCE_PATH"), "utf8"));
    assert.deepEqual(evidence.entries, [...entryIdOf.values()].sort());
    writeFileSync(`${env("EVIDENCE_PATH")}.entry`, entryIdOf.get(loser.userId!)!);
    console.log(`EVIDENCE ${JSON.stringify(evidence)}`);

    const final = (await record())!;
    console.log(`CONTRACT ${explorer}/contract/${final.contract_id}`);
    console.log(`CAMPAIGN ${(await giveaway()).stellar_campaign_id}`);
    for (const key of ["fund_tx", "freeze_tx", "draw_tx", "claim_tx"] as const) {
      assert.ok(final[key], `missing ${key}`);
      console.log(`TX ${key} ${explorer}/tx/${final[key]}`);
    }
    // The limit: the claim freed the first slot, so three more locks fit and a fourth does not.
    let openPath = "";
    const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 16);
    for (let n = 1; n <= 4; n++) {
      const extra = await publish(`DEMO test limit ${n} ${run}`, tomorrow);
      const extraId = extra.split("/").pop()!;
      openPath ||= extra;
      const locked = async () =>
        Boolean((await admin.from("giveaways").select("stellar_campaign_id").eq("id", extraId).single()).data!.stellar_campaign_id);
      if (n <= 3) {
        await step(organizer, extra, /Lock 10 test XLM/, locked);
      } else {
        await organizer.page.getByRole("button", { name: "Lock 10 test XLM" }).click();
        await sees(organizer.page, "You already have 3 locked rewards.");
        assert.equal(await locked(), false);
        console.log("REFUSED a fourth active lock in the app");
      }
    }
    // The participant can find the campaign again.
    await loser.open("/dashboard");
    await sees(loser.page, "Campaigns you joined");
    await sees(loser.page, `DEMO test campaign ${run}`);
    console.log("LISTED the joined campaign on the participant's dashboard");

    // Open campaign cards count down too (the three locked above close tomorrow).
    await visitor.open("/explore");
    assert.ok((await visitor.page.getByTestId("countdown").locator("dd").count()) >= 12);
    // Phone-sized screenshots of the built app, for review.
    if (shots) {
      for (const [who, route, name] of [
        [visitor, "/", "home"], [visitor, "/explore", "participate"],
        [organizer, "/create", "create"], [loser, "/dashboard", "dashboard"],
      ] as const) {
        await who.page.setViewportSize({ width: 390, height: 844 });
        await who.open(route);
        await shot(who.page, name);
      }
    }
    await audit(
      [
        [visitor, ["/", "/explore", "/testing", "/how-it-works", "/login", "/terms", "/privacy", openPath, path, `${path}/proof`, "/no-such-page"]],
        [organizer, ["/create", "/request", "/request?kind=testing", "/dashboard", `/dashboard/${id}`, openPath]],
        [loser, ["/dashboard", path]],
      ],
    );

    // Keyboard: the skip link comes first, then the brand, then the language selector.
    await visitor.open("/");
    const focused = () => visitor.page.evaluate("document.activeElement.tagName + ' ' + document.activeElement.textContent.trim()");
    await visitor.page.keyboard.press("Tab");
    assert.match(await focused(), /^A Skip to content$/);
    await visitor.page.keyboard.press("Tab");
    await visitor.page.keyboard.press("Tab");
    assert.match(await focused(), /^SELECT /);
    console.log("KEYBOARD reaches the skip link and the language selector");

    if (shots) {
      const extra = [["hausa", "ha", 390, "/"], ["french", "fr", 390, openPath], ["desktop", "en", 1280, "/"], ["detail", "en", 1280, openPath]] as const;
      for (const [name, language, width, route] of extra) {
        await visitor.page.context().addCookies([{ name: "presswin_lang", value: language, url: app }]);
        await visitor.page.setViewportSize({ width, height: 844 });
        await visitor.open(route);
        await shot(visitor.page, name);
      }
    }
    console.log("PASS app flow");
  } finally {
    await browser.close();
  }
});
