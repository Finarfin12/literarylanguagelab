import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
const repo = path.resolve(process.argv[2] || ".");
const require = createRequire(path.join(repo, "package.json")), ts = require("typescript");
const K = await import(pathToFileURL(path.join(repo, "lib/kala-starters.ts")).href);
const R = await import(pathToFileURL(path.join(repo, "lib/reading-shelf.ts")).href);
const uid = "own-user";
let loggedIn = true, missing = false;
const calls: { table: string; filters: [string, unknown][] }[] = [];
const rows: Record<string, Record<string, unknown>[]> = {
  profiles: [{ id: uid, cefr_level: "B1" }, { id: "other-user", cefr_level: "C2" }],
  vocabulary: [{ user_id: "other-user", word: "private-word", created_at: "2099", next_review_at: "2000" }, { user_id: uid, word: "wonder", created_at: "2026", next_review_at: "2000" }],
  reading_sessions: [{ user_id: "other-user", source_key: "gutenberg_1", source_title: "Private Book", last_active_at: "2099" }, { user_id: uid, source_key: "gutenberg_2", source_title: "Own Book", progress_pct: 10, last_active_at: "2026" }],
};
function from(table: string) {
  const filters: [string, unknown][] = [];
  let limit = Infinity, order = "", asc = false;
  const execute = async (single = false) => {
    calls.push({ table, filters });
    if (missing) return { data: null, error: { code: "42P01" } };
    const data = rows[table].filter(r => filters.every(([key, value]) => key.startsWith("lte:") ? String(r[key.slice(4)]) <= String(value) : r[key] === value)).sort((a, b) => String(a[order]).localeCompare(String(b[order])) * (asc ? 1 : -1)).slice(0, limit);
    return { data: single ? data[0] : data, error: null };
  };
  const q = { select() { return q; }, eq(k: string, v: unknown) { filters.push([k, v]); return q; }, lte(k: string, v: unknown) { filters.push([`lte:${k}`, v]); return q; }, order(k: string, o: { ascending: boolean }) { order = k; asc = o.ascending; return q; }, limit(n: number) { limit = n; return q; }, maybeSingle() { return execute(true); }, then(resolve: (v: unknown) => void) { return execute().then(resolve); } };
  return q;
}
const serverModule = { exports: {} as { loadKalaStarters: (o?: unknown) => Promise<{ starters: { text: string; personal?: boolean }[]; storageKey: string }> } };
const deps: Record<string, unknown> = { "server-only": {}, "@/utils/supabase/get-user": { getRequestUser: async () => ({ user: loggedIn ? { id: uid } : null, supabase: { from } }) }, "@/lib/reading-shelf": R, "@/lib/kala-starters": K };
const js = ts.transpileModule(fs.readFileSync(path.join(repo, "lib/kala-starters-server.ts"), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
new Function("require", "exports", "module", js)((name: string) => { assert.ok(name in deps, name); return deps[name]; }, serverModule.exports, serverModule);
const result = await serverModule.exports.loadKalaStarters();
assert.ok(result.starters.some(s => s.text.includes("wonder")));
assert.ok(result.starters.some(s => s.text.includes("Own Book")));
assert.ok(result.starters.every(s => !/private/i.test(s.text)));
assert.equal(result.storageKey, "kala-starters:" + uid);
for (const c of calls) assert.ok(c.filters.some(([k, v]) => k === (c.table === "profiles" ? "id" : "user_id") && v === uid), c.table);
calls.length = 0;
const card = await serverModule.exports.loadKalaStarters({ includePersonal: false, count: 1, categories: ["kosakata"] });
assert.ok(card.starters.every(s => !s.personal));
assert.deepEqual(calls.map(c => c.table), ["profiles"]);
loggedIn = false; calls.length = 0;
const guest = await serverModule.exports.loadKalaStarters();
assert.equal(guest.storageKey, "kala-starters:guest");
assert.equal(calls.length, 0);
assert.ok(guest.starters.every(s => !s.personal));
loggedIn = true; missing = true;
const fallback = await serverModule.exports.loadKalaStarters();
assert.equal(fallback.starters.length, 4);
assert.ok(fallback.starters.every(s => !s.personal));
console.log("ok - server ownership, latest/due/shelf templates, guest privacy and missing-data fallback; no AI dependency");
