import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { TABLE_COLUMNS } from "../src/types";

const dir = new URL("../../../supabase/migrations/", import.meta.url);
const sql = readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => readFileSync(new URL(f, dir), "utf8"))
  .join("\n");

const tables = Object.keys(TABLE_COLUMNS) as (keyof typeof TABLE_COLUMNS)[];

test("migrations declare exactly the columns the code expects", () => {
  for (const table of tables) {
    const body = sql.match(new RegExp(`create table public\\.${table} \\(\\n([\\s\\S]*?)\\n\\);`))?.[1];
    assert.ok(body, `missing table ${table}`);
    const columns = body
      .split("\n")
      .map((line) => line.match(/^  ([a-z_]+) /)?.[1])
      .filter((name): name is string => !!name && !["constraint", "unique", "check", "foreign"].includes(name));
    for (const [, added] of sql.matchAll(new RegExp(`alter table public\\.${table}\\s+(add column [^;]*);`, "g"))) {
      for (const [, name] of added!.matchAll(/add column ([a-z_]+)/g)) columns.push(name!);
    }
    assert.deepEqual(columns, [...TABLE_COLUMNS[table]], table);
  }
});

test("every table has Row Level Security enabled", () => {
  for (const table of tables) {
    assert.ok(sql.includes(`alter table public.${table} enable row level security;`), table);
  }
});

test("duplicate entries are prevented by constraints", () => {
  assert.match(sql, /unique \(giveaway_id, user_id\)/);
  assert.match(sql, /unique \(giveaway_id, social_platform, social_user_id\)/);
});

test("users get no write policy or grant on draws, and no entry changes", () => {
  assert.doesNotMatch(sql, /on public\.draws for (insert|update|delete|all)/);
  assert.doesNotMatch(sql, /on public\.entries for (update|delete|all)/);
  assert.doesNotMatch(sql, /grant (insert|update|delete)[^;]*public\.draws[^;]*to[^;]*(anon|authenticated)/);
});
