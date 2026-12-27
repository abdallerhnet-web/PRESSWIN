/** Presses "Continue with X" in a real browser and checks where it leads. X itself is not contacted. */
const { createRequire } = require("node:module");
const { join } = require("node:path");
const { chromium } = createRequire(join(process.env.PLAYWRIGHT_DIR, "package.json"))("playwright-core");

(async () => {
  // X is made unreachable: only the fact that the browser navigates there matters.
  const browser = await chromium.launch({ args: ["--host-resolver-rules=MAP x.com 0.0.0.0, MAP twitter.com 0.0.0.0"] });
  try {
    const page = await browser.newPage();
    let asked;
    const reached = new Promise((done) => (asked = done));
    // Unlike page.route, this also sees the address a redirect leads to.
    page.on("request", (request) => {
      if (request.isNavigationRequest() && /^https:\/\/(x|twitter)\.com\//.test(request.url())) asked(request.url());
    });
    await page.goto(`${process.env.PUBLIC_URL}/login`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Continue with X/i }).click();
    const url = await Promise.race([reached, new Promise((_, fail) => setTimeout(() => fail(new Error("Never reached X")), 30_000))]);
    if (!url.includes("oauth2/authorize")) throw new Error("Unexpected X address");
    console.log("ok - the Continue with X button reaches X");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(`FAIL ${error.message}`);
  process.exit(1);
});
