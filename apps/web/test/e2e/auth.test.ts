/** Drives the real forms of a running build (APP_URL) backed by a local Supabase. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

const app = process.env.APP_URL ?? "http://localhost:3000";
const jar = new Map<string, string>();

async function request(path: string, body?: FormData): Promise<Response> {
  const response = await fetch(new URL(path, app), {
    method: body ? "POST" : "GET",
    body,
    redirect: "manual",
    headers: {
      cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "),
      ...(body ? { origin: new URL(app).origin } : {}),
    },
  });
  for (const line of response.headers.getSetCookie()) {
    const [pair = ""] = line.split(";");
    const at = pair.indexOf("=");
    const name = pair.slice(0, at);
    const value = pair.slice(at + 1);
    if (value) jar.set(name, value);
    else jar.delete(name);
  }
  return response;
}

const unescape = (s: string) =>
  s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/** Submits a page's form the way a browser without JavaScript would. */
async function submit(path: string, values: Record<string, string>): Promise<Response> {
  const html = await (await request(path)).text();
  const form = html.match(/<form[\s\S]*?<\/form>/)?.[0];
  assert.ok(form, `no form on ${path}`);
  const body = new FormData();
  for (const [tag] of form.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) {
    const name = tag.match(/name="([^"]*)"/)?.[1];
    if (name) body.set(unescape(name), unescape(tag.match(/value="([^"]*)"/)?.[1] ?? ""));
  }
  for (const [key, value] of Object.entries(values)) body.set(key, value);
  return request(path, body);
}

const location = (r: Response) => new URL(r.headers.get("location") ?? "", app).pathname;

test("register, protected dashboard, logout and login", async () => {
  const id = randomUUID().slice(0, 8);
  const account = { email: `web-${id}@example.com`, password: "correct-horse-battery" };

  const blocked = await request("/dashboard");
  assert.equal(blocked.status, 307);
  assert.equal(location(blocked), "/login");

  const registered = await submit("/register", { ...account, username: `web_${id}`, displayName: "Web Tester" });
  assert.equal(registered.status, 303);
  assert.equal(location(registered), "/dashboard");

  const dashboard = await request("/dashboard");
  assert.equal(dashboard.status, 200);
  assert.match(await dashboard.text(), new RegExp(`web_${id}`));

  const out = await submit("/dashboard", {});
  assert.equal(location(out), "/");
  assert.equal((await request("/dashboard")).status, 307);

  const wrong = await submit("/login", { ...account, password: "wrong-password" });
  assert.match(await wrong.text(), /Email or password is incorrect/);

  const back = await submit("/login", account);
  assert.equal(location(back), "/dashboard");
  assert.equal((await request("/dashboard")).status, 200);
});
