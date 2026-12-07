/* eslint-disable @typescript-eslint/no-explicit-any -- HTTP/clock/Next transport fixtures only */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const repo = path.resolve(process.argv[2] ?? ".");
const fileUrl = (p: string) => pathToFileURL(path.join(repo, p)).href;
const moduleUrl = (s: string) => "data:text/javascript;base64," + Buffer.from(s).toString("base64");
function compile(p: string, replacements: Record<string, string>) {
  let code = ts.transpileModule(fs.readFileSync(path.join(repo, p), "utf8"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  for (const [from, to] of Object.entries(replacements)) code = code.replaceAll(JSON.stringify(from), JSON.stringify(to));
  return moduleUrl(code);
}
class Clock {
  time = 0; seq = 0; tasks = new Map<number, { at: number; fn: () => void }>();
  set = (fn: () => void, delay: number) => { const id = ++this.seq; this.tasks.set(id, { at: this.time + delay, fn }); return id; };
  clear = (id: number) => { this.tasks.delete(id); };
  async drive<T>(promise: Promise<T>): Promise<T> {
    let done = false, value: T | undefined, failure: unknown;
    promise.then(v => { value = v; done = true; }, e => { failure = e; done = true; });
    for (let turn = 0; !done && turn < 1000; turn++) {
      for (let i = 0; i < 100; i++) await Promise.resolve();
      if (done) break;
      const task = [...this.tasks].sort((a, b) => a[1].at - b[1].at)[0];
      assert.ok(task, "pending route must have timer"); this.tasks.delete(task[0]); this.time = task[1].at; task[1].fn();
    }
    assert.ok(done); if (failure) throw failure;
    return value!;
  }
}
type Plan = { status?: number; body?: string | Uint8Array; headers?: Record<string, string>; hang?: boolean; headerDelay?: number; reset?: boolean; redirect?: string };
const encoder = new TextEncoder();
const state = { clock: new Clock(), runtime: {} as any, logs: [] as any[], calls: [] as string[], opened: 0, closed: 0,
  metadata: null as any, metadataCalls: 0 };
Reflect.set(globalThis, "__gutenbergRouteFixture", state);
const blocked = moduleUrl(`export function createClient(){throw Error('DB forbidden')} export function getRateLimit(){throw Error('AI config forbidden')} export function isFeatureOn(){throw Error('flag DB forbidden')}`);
const next = moduleUrl("export const NextResponse=Response;");
const rate = compile("lib/rate-limit.ts", {
  "next/server": next, "@/utils/supabase/server": blocked, "@/lib/ai-config": blocked,
  "@/lib/ai/flags": blocked, "@/lib/rate-limit-rules": fileUrl("lib/rate-limit-rules.ts"),
});
const responseModule = moduleUrl(`import {gutenbergTextResponse as handler} from ${JSON.stringify(fileUrl("lib/gutenberg-text-response.ts"))};export function gutenbergTextResponse(req){const s=globalThis.__gutenbergRouteFixture;return handler(req,{runtime:s.runtime,log:event=>s.logs.push(event)})}`);
const metadataModule = moduleUrl("export async function iaMetadataCached(){const s=globalThis.__gutenbergRouteFixture;s.metadataCalls++;return s.metadata}");
const route = await import(compile("app/api/gutenberg/text/route.ts", {
  "next/server": next, "@/lib/rate-limit": rate,
  "@/lib/internet-archive": fileUrl("lib/internet-archive.ts"),
  "@/lib/internet-archive-server": metadataModule, "@/lib/book-blocks": fileUrl("lib/book-blocks.ts"),
  "@/lib/gutenberg-text-response": responseModule,
}));
const makeText = (id: string) => {
  const header = fs.readFileSync(path.join(repo, `tests/fixtures/gutenberg/${id}-header.txt`), "utf8");
  const title = id === "1400" ? "GREAT EXPECTATIONS" : "KAKSI KAUPUNKIA";
  return header + `\nSynthetic fixture paragraph, not the full book.\n\n*** END OF THE PROJECT GUTENBERG EBOOK ${title} ***\n`;
};
const realHeader1400 = makeText("1400"); const finnish = makeText("48023");
let currentPlans: Plan[] = [];
function setup(plans: Plan[]) {
  state.clock = new Clock(); state.logs = []; state.calls = []; state.opened = 0; state.closed = 0;
  currentPlans = plans;
  state.runtime = { now: () => state.clock.time, wallNow: () => 0, random: () => 0,
    setTimer: state.clock.set, clearTimer: state.clock.clear,
    fetch: async (url: string, init: RequestInit) => {
      assert.equal(init.redirect, "manual"); assert.equal(init.cache, "no-store");
      assert.ok(!url.includes("/files/")); state.calls.push(url);
      const p = currentPlans[Math.min(state.calls.length - 1, currentPlans.length - 1)];
      if (p.reset) throw Object.assign(new Error("synthetic-reset-private-query"), { code: "ECONNRESET" });
      if (p.headerDelay) await new Promise<void>((resolve, reject) => {
        const abort = () => { state.clock.clear(timer); reject(init.signal?.reason); };
        const timer = state.clock.set(() => { init.signal?.removeEventListener("abort", abort); resolve(); }, p.headerDelay!);
        init.signal?.addEventListener("abort", abort, { once: true });
      });
      let finished = false, sent = false; state.opened++;
      const finish = () => { if (!finished) { finished = true; state.closed++; } };
      const body = new ReadableStream<Uint8Array>({
        pull(c) { if (p.hang) return; if (sent) { finish(); c.close(); } else { sent = true; c.enqueue(typeof p.body === "string" ? encoder.encode(p.body) : p.body ?? encoder.encode(realHeader1400)); } },
        cancel() { finish(); },
      }, { highWaterMark: 0 });
      return new Response(body, { status: p.status ?? (p.redirect ? 302 : 200), headers: { "Content-Type": "text/plain; charset=UTF-8", ...(p.redirect ? { Location: p.redirect } : {}), ...p.headers } });
    },
  };
}
let ip = 0;
const request = (id = "1400", query = "", signal?: AbortSignal, source?: string, address?: string) => new Request(`https://app.invalid/api/gutenberg/text?url=${encodeURIComponent(source ?? `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`)}${query}`, { headers: { "x-forwarded-for": address ?? `fixture-${++ip}` }, signal });
const matrix: any[] = [];
async function run(name: string, plans: Plan[], options: { id?: string; query?: string; source?: string; status?: number; code?: string; requests?: number; abortAt?: number } = {}) {
  setup(plans); const client = new AbortController();
  if (options.abortAt !== undefined) state.clock.set(() => client.abort(), options.abortAt);
  const response: Response = await state.clock.drive(route.GET(request(options.id, options.query, client.signal, options.source)));
  const value = await response.json();
  assert.equal(response.status, options.status ?? 200, name);
  if (options.code) { assert.equal(value.code, options.code); assert.equal(response.headers.get("cache-control"), "no-store"); }
  else assert.equal(response.headers.get("cache-control"), "public, max-age=86400, stale-while-revalidate=604800");
  if (options.requests !== undefined) assert.equal(state.calls.length, options.requests, name);
  assert.ok(state.calls.length <= 12); assert.ok(state.clock.time <= 20000);
  assert.equal(state.opened, state.closed); assert.equal(state.clock.tasks.size, 0);
  assert.ok(state.logs.every(x => Object.keys(x).every(k => ["bookId", "sourceKind", "phase", "attempt", "elapsedMs", "upstreamStatus", "errorCode"].includes(k))));
  assert.ok(!JSON.stringify(state.logs).includes("Synthetic fixture")); assert.ok(!JSON.stringify(state.logs).includes("private-query"));
  matrix.push({ name, status: response.status, code: value.code ?? null, attempts: Math.max(0, ...state.logs.map(x => x.attempt)), requests: state.calls.length, durationMs: state.clock.time, opened: state.opened, closed: state.closed, timers: state.clock.tasks.size, cache: "cold fixture", phases: state.logs.map(x => x.phase) });
  console.log(`ok - ${name}`); return { response, value };
}

const good = await run("1400 504 then 200 single API", [{ status: 504 }, {}], { requests: 2 });
assert.equal(good.value.title, "Great Expectations"); assert.equal(good.value.author, "Charles Dickens"); assert.ok(good.value.blocks.length);
const fi = await run("48023 Finnish identity", [{ body: finnish }], { id: "48023", requests: 1 });
assert.equal(fi.value.title, "Kaksi kaupunkia"); assert.equal(fi.value.author, "Charles Dickens");
await run("504 continuously no cache", [{ status: 504 }], { status: 502, code: "UPSTREAM_UNAVAILABLE", requests: 3 });
await run("application deadline", [{ hang: true }], { status: 504, code: "DEADLINE_EXCEEDED", requests: 3 });
await run("platform-style 504 is upstream failure", [{ status: 504, headers: { "Content-Type": "text/html" }, body: "fixture platform timeout" }], { status: 502, code: "UPSTREAM_UNAVAILABLE", requests: 3 });
await run("client abort body", [{ hang: true }], { abortAt: 125, status: 499, code: "CLIENT_ABORTED", requests: 1 });
await run("client abort backoff", [{ status: 503 }], { abortAt: 125, status: 499, code: "CLIENT_ABORTED", requests: 1 });
for (const [status, code, retry] of [[401, "UPSTREAM_FORBIDDEN", false], [403, "UPSTREAM_FORBIDDEN", false], [404, "BOOK_NOT_FOUND", false], [429, "UPSTREAM_RATE_LIMITED", true]] as const) {
  const result = await run(`denial ${status}`, [{ status, headers: { "Retry-After": "60" } }], { status: status === 401 ? 403 : status, code, requests: 1 });
  assert.equal(result.value.canRetry, retry);
  if (status === 429) assert.equal(result.response.headers.get("retry-after"), "60");
}
const badRetry = await run("malformed retry-after", [{ status: 429, headers: { "Retry-After": "not-a-date" } }], { status: 429, code: "UPSTREAM_RATE_LIMITED" });
assert.equal(badRetry.response.headers.get("retry-after"), null);
for (const [name, p] of [
  ["HTML200 plain", { body: "<!doctype html><html>Error</html>" }],
  ["wrong content type", { headers: { "Content-Type": "text/html" } }],
  ["wrong charset", { headers: { "Content-Type": "text/plain; charset=iso-8859-1" } }],
  ["wrong ID", { body: realHeader1400.replace("#1400", "#48023") }],
  ["wrong title", { body: realHeader1400.replace("Title: Great Expectations", "Title: A different book") }],
  ["wrong language", { body: realHeader1400.replace("Language: English", "Language: Finnish") }],
  ["missing end marker", { body: realHeader1400.split("*** END OF")[0] }],
  ["wrong end edition", { body: realHeader1400.replace("END OF THE PROJECT GUTENBERG EBOOK GREAT EXPECTATIONS", "END OF THE PROJECT GUTENBERG EBOOK ANOTHER EDITION") }],
  ["full206 rejected", { status: 206, headers: { "Content-Range": "bytes 0-100/200" } }],
  ["invalid UTF8", { body: new Uint8Array([0xff]) }],
] as [string, Plan][]) await run(name, [p], { status: 502, code: "INVALID_TEXT", requests: 1 });
await run("48023 English translation rejected", [{ body: finnish.replace("Language: Finnish", "Language: English") }], { id: "48023", status: 502, code: "INVALID_TEXT" });
await run("oversize header", [{ headers: { "Content-Length": "16777217" } }], { status: 413, code: "TEXT_TOO_LARGE", requests: 1 });
await run("oversize stream", [{ body: new Uint8Array(16777217) }], { status: 413, code: "TEXT_TOO_LARGE" });
await run("character cap", [{ body: "x".repeat(6000001) }], { status: 413, code: "TEXT_TOO_LARGE" });
const targetBytes = 16777216;
const baseBytes = encoder.encode(realHeader1400).length;
const spare = targetBytes - baseBytes;
const padding = "€".repeat(Math.floor(spare / 3)) + "x".repeat(spare % 3);
const exactFull = realHeader1400.replace("Synthetic fixture paragraph, not the full book.", "Synthetic fixture paragraph, not the full book." + padding);
assert.equal(encoder.encode(exactFull).length, targetBytes);
await run("valid full text exact byte cap", [{ body: exactFull }], { requests: 1 });
const metaPrefix = "Title: Great Expectations\n\nAuthor: Charles Dickens\n\n";
const metadata = encoder.encode(metaPrefix + "a".repeat(8191 - metaPrefix.length) + "€tail");
for (const status of [200, 206]) {
  const result = await run(`metadata cap UTF8 ${status}`, [{ status, body: metadata, headers: status === 206 ? { "Content-Range": "bytes 0-8191/9000" } : {} }], { query: "&meta=1" });
  assert.equal(result.value.title, "Great Expectations"); assert.equal(result.value.author, "Charles Dickens");
}
const unknown = await run("metadata no identity fields available", [{ body: "Project Gutenberg header incomplete" }], { query: "&meta=1" });
assert.deepEqual(unknown.value, { title: null, author: null });
await run("metadata wrong ID", [{ body: "Title: Great Expectations\n[eBook #48023]" }], { query: "&meta=1", status: 502, code: "INVALID_TEXT" });
await run("invalid URL never fetched", [{}], { source: "https://user:secret@www.gutenberg.org/cache/epub/1400/pg1400.txt?private-query", status: 400, code: "INVALID_URL", requests: 0 });
await run("known HTTP normalised HTTPS", [{}], { source: "http://www.gutenberg.org/cache/epub/1400/pg1400.txt", requests: 1 });
await run("private redirect never fetched", [{ redirect: "https://127.0.0.1/private" }], { status: 400, code: "INVALID_URL", requests: 1 });
const redirect: Plan = { redirect: "/ebooks/1400.txt.utf-8" };
await run("12 hops across 3 attempts", [redirect, redirect, redirect, { status: 503 }, redirect, redirect, redirect, { status: 503 }, redirect, redirect, redirect, {}], { requests: 12 });
await run("redirect loop ceiling", [redirect], { status: 400, code: "INVALID_URL", requests: 4 });

// Model the existing outer HTTP cache only; production code adds no memory/stale cache.
const cache = new Map<string, { response: Response; at: number }>(); let fixtureNow = 0;
async function edge(req: Request, enabled: boolean) {
  const hit = enabled ? cache.get(req.url) : undefined;
  if (hit && fixtureNow - hit.at < 86400) return { response: hit.response.clone(), cache: "HIT" };
  const response: Response = await state.clock.drive(route.GET(req));
  if (enabled && response.ok && response.headers.get("cache-control")?.includes("max-age=86400")) cache.set(req.url, { response: response.clone(), at: fixtureNow });
  return { response, cache: "MISS" };
}
setup([{ body: finnish }]); const cachedRequest = request("48023");
assert.equal((await edge(cachedRequest, true)).cache, "MISS"); assert.equal(state.calls.length, 1);
currentPlans = [{ status: 504 }]; const warm = await edge(cachedRequest, true);
assert.equal(warm.cache, "HIT"); assert.equal((await warm.response.json()).title, "Kaksi kaupunkia"); assert.equal(state.calls.length, 1, "HIT did not contact upstream and is not recovery");
fixtureNow = 86401; const expired = await edge(cachedRequest, true); assert.equal(expired.cache, "MISS"); assert.equal(expired.response.status, 502);
// No stale policy invented; an expired fixture is not served as a new application fallback.
cache.clear(); setup([{ status: 504 }]); assert.equal((await edge(request(), true)).response.status, 502); assert.equal(cache.size, 0);
setup([{}]); assert.equal((await edge(request(), true)).response.status, 200); assert.equal(cache.size, 1);
setup([{}]); await edge(request(), false); await edge(request(), false); assert.equal(state.calls.length, 2);
matrix.push({ name: "cache cold/warm/disabled/error/expiry", success: true, warmUpstreamRequests: 0, errorCacheEntries: 0, policy: "outer fixture only, unchanged 86400/604800 HTTP contract" });

// Actual route + actual memory rate limiter: only metadata and HTTP are mocked, never DB.
setup([{}]); for (let i = 0; i < 60; i++) assert.equal((await state.clock.drive<Response>(route.GET(request("1400", "", undefined, undefined, "rate-limit-fixture")))).status, 200);
const limited: Response = await state.clock.drive<Response>(route.GET(request("1400", "", undefined, undefined, "rate-limit-fixture")));
assert.equal(limited.status, 429); assert.equal((await limited.json()).code, "RATE_LIMITED"); assert.equal(limited.headers.get("retry-after"), "60"); assert.equal(state.calls.length, 60);

// IA keeps its own policy/parser. Do not apply Gutenberg identity checks or claim a new IA cap.
const originalFetch = globalThis.fetch; let iaRequests = 0;
const iaUrl = "https://archive.org/download/fixture/fixture_djvu.txt";
globalThis.fetch = async () => { iaRequests++; return new Response("the eigh-\nteenth century", { headers: { "Content-Type": "text/plain" } }); };
try {
  const iaReq = () => request("1400", "", undefined, iaUrl);
  state.metadata = null; assert.equal((await route.GET(iaReq())).status, 404); assert.equal(iaRequests, 0);
  state.metadata = { metadata: { mediatype: "texts", collection: "inlibrary" }, files: [{ name: "fixture_djvu.txt" }] };
  assert.equal((await route.GET(iaReq())).status, 403); assert.equal(iaRequests, 0);
  state.metadata = { metadata: { mediatype: "texts", collection: "gutenberg", language: "eng" }, files: [] };
  assert.equal((await route.GET(iaReq())).status, 404); assert.equal(iaRequests, 0);
  state.metadata.files = [{ name: "fixture_djvu.txt" }];
  const ocr = await route.GET(iaReq()); const data = await ocr.json(); assert.equal(data.ocr, true); assert.equal(data.blocks[0].text, "the eighteenth century");
  assert.equal(ocr.headers.get("cache-control"), "public, max-age=86400, stale-while-revalidate=604800"); assert.equal(iaRequests, 1);
} finally { globalThis.fetch = originalFetch; Reflect.deleteProperty(globalThis, "__gutenbergRouteFixture"); }
matrix.push({ name: "route rate limit 60 and IA missing/forbidden/ownership/OCR", success: true, iaNetworkRequests: iaRequests, iaBoundedCap: "unchanged legacy, not integrated" });
if (process.env.GUTENBERG_ROUTE_REPORT) fs.writeFileSync(process.env.GUTENBERG_ROUTE_REPORT, JSON.stringify(matrix, null, 2));
console.log(`${matrix.length} route scenarios PASS; no DB, external network, real accounts or paid AI; overrides restored.`);

