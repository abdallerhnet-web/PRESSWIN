/** Test-only. Writes the identity row the Auth server creates after a real X login. */
import { execFileSync } from "node:child_process";

export function linkXIdentity(userId: string, xId: string, handle: string, name = handle): void {
  const url = process.env.DB_URL;
  if (!url || !/@(127\.0\.0\.1|localhost):/.test(url)) throw new Error("DB_URL must point at a local database");
  if (![userId, xId, handle, name].every((v) => /^[A-Za-z0-9_ -]+$/.test(v))) throw new Error("Unsafe test value");
  const data = JSON.stringify({ sub: xId, provider_id: xId, user_name: handle, full_name: name, avatar_url: "https://pbs.twimg.com/a.jpg" });
  execFileSync("psql", [url, "-v", "ON_ERROR_STOP=1", "-qc",
    `insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
     values ('${xId}', '${userId}', '${data}', 'x', now(), now(), now())`]);
}

/** Test-only. Admins are added by the database owner, never through the app. */
export function makeAdmin(userId: string): void {
  const url = process.env.DB_URL;
  if (!url || !/@(127\.0\.0\.1|localhost):/.test(url)) throw new Error("DB_URL must point at a local database");
  if (!/^[0-9a-f-]{36}$/.test(userId)) throw new Error("Unsafe test value");
  execFileSync("psql", [url, "-v", "ON_ERROR_STOP=1", "-qc", `insert into public.admins (user_id) values ('${userId}') on conflict do nothing`]);
}
