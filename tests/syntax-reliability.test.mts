import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const repo = path.resolve(process.argv[2] ?? ".");
const imp = (file: string) => import(pathToFileURL(path.join(repo, file)).href);
const contract = await imp("lib/reader/syntax-contract.ts");
const chunks = await imp("lib/reader/sentence-chunks.ts");
const align = await imp("lib/reader/syntax-align.ts");
const engine = await imp("lib/reader/syntax-session.ts");
let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) { await fn(); passed++; console.log("ok - " + name); }
const fixture = JSON.parse(fs.readFileSync(path.join(repo, "data/syntax-golden/fixtures.json"), "utf8"));
const six = "The fox runs. The dog sleeps. ".repeat(6);
const valid = (text: string) => ({ tokens: [{ text, role: "Other" }] });
const exact = (session: ReturnType<typeof engine.createSyntaxSession>) => session.getSnapshot().parts.map((p: { text: string; tokens?: { word: string }[] }) => p.tokens?.map(t => t.word).join("") ?? p.text).join("");
const tick = () => new Promise<void>(r => setImmediate(r));

await test("T1 exact source slices: golden, Unicode, leading ellipsis, whitespace, abbreviations", () => {
  for (const text of [...fixture.entries.map((e: { text: string }) => e.text), "  …Hello world.\n Dr. Smith met Mrs. Grey. Mr. Brown left.  ", "...Hello world.", "  " + "word ".repeat(120), "\n\t", "“Go!” she said. Then she left."]) {
    const parts = chunks.segmentSyntax(text);
    assert.equal(parts.map((p: { text: string }) => p.text).join(""), text);
    for (const p of parts) assert.equal(text.slice(p.start, p.end), p.text);
  }
  assert.equal(chunks.splitSentences("Dr. Smith met Mrs. Grey. Mr. Brown left.").length, 2);
  assert.equal(chunks.segmentSyntax("word ".repeat(120)).length, 1);
});
await test("T1 >6000-character sentence unsupported, no transport, original remains", async () => {
  let calls = 0; const text = "w".repeat(6001), s = engine.createSyntaxSession(text, async () => { calls++; return valid(text); });
  await s.start(); assert.equal(calls, 0); assert.equal(s.getSnapshot().parts[0].status, "unsupported"); assert.equal(exact(s), text);
});
await test("T2 strict object/schema/roles/output guard; whitespace Other is legitimate", () => {
  for (const data of [null, [], { tokens: [] }, { tokens: [null] }, { tokens: [{ text: 42, role: "Subject" }] }, { tokens: [{ text: "", role: "Other" }] }, { tokens: [{ text: "x", role: "Bad" }] }, valid("x".repeat(12001))]) assert.equal(contract.parseSyntaxTokens(data), null);
  assert.ok(contract.parseSyntaxTokens(valid(" "))); assert.ok(contract.parseSyntaxTokens(valid("x".repeat(12000))));
  for (const text of [null, 42, [], "", " ", "x".repeat(6001)]) assert.equal(contract.validSyntaxInput(text), false);
  assert.equal(contract.validSyntaxInput("x".repeat(6000)), true);
});
await test("T3 six parts: complete,1/3/6 failed, exact text and counts", async () => {
  assert.equal(chunks.segmentSyntax(six).length, 6);
  for (const failures of [0, 1, 3, 6]) {
    let calls = 0;
    const s = engine.createSyntaxSession(six, async (text: string) => { if (calls++ < failures) throw new engine.SyntaxRequestError("fixture failure"); return valid(text); });
    assert.equal(exact(s), six); const pending = s.start(); assert.equal(exact(s), six); await pending;
    const summary = engine.syntaxSummary(s.getSnapshot());
    assert.equal(summary.failed, failures); assert.equal(summary.success, 6 - failures);
    assert.equal(summary.kind, failures === 0 ? "complete" : failures === 6 ? "error" : "partial");
    assert.equal(exact(s), six); assert.equal(calls, 6);
  }
});
await test("T3 missing/duplicated/reversed tokens limited; neutral gaps are valid", async () => {
  const text = "The fox saw the dog.";
  for (const tokens of [[{ text: "fox", role: "Subject" }, { text: "missing", role: "Verb" }], [{ text: "fox", role: "Subject" }, { text: "fox", role: "Subject" }], [{ text: "dog", role: "Object" }, { text: "fox", role: "Subject" }]]) {
    const s = engine.createSyntaxSession(text, async () => ({ tokens })); await s.start(); assert.equal(engine.syntaxSummary(s.getSnapshot()).kind, "limited"); assert.equal(exact(s), text);
  }
  const sparse = engine.createSyntaxSession(text, async () => ({ tokens: [{ text: "fox", role: "Subject" }] })); await sparse.start(); assert.equal(engine.syntaxSummary(sparse.getSnapshot()).kind, "complete"); assert.equal(exact(sparse), text);
  assert.equal(align.alignSyntax(text, [{ word: "not present", role: "Subject" }]).unmatched.length, 1);
});
await test("T4 retry only failed/invalid/limited, retains valid and clears old error", async () => {
  let calls = 0, first = true;
  const s = engine.createSyntaxSession(six, async (text: string) => { calls++; if (first && calls === 2) throw new engine.SyntaxRequestError("first error"); return valid(text); });
  await s.start(); const good = s.getSnapshot().parts[0].tokens; first = false; await s.retry();
  assert.equal(calls, 7); assert.equal(s.getSnapshot().parts[0].tokens, good); assert.equal(engine.syntaxSummary(s.getSnapshot()).kind, "complete"); assert.ok(s.getSnapshot().parts.every((p: { error?: string }) => !p.error));
  const limited = engine.createSyntaxSession("The fox sleeps.", async () => (++calls === 8 ? { tokens: [{ text: "missing", role: "Verb" }] } : valid("The fox sleeps."))); await limited.start(); assert.equal(engine.syntaxSummary(limited.getSnapshot()).kind, "limited"); await limited.retry(); assert.equal(engine.syntaxSummary(limited.getSnapshot()).kind, "complete");
});
await test("T4 max3 concurrent, cancel stops scheduling, stale response ignored and reopen works", async () => {
  let calls = 0, live = 0, peak = 0; const releases: (() => void)[] = []; const signals: AbortSignal[] = [];
  const s = engine.createSyntaxSession(six, (text: string, signal: AbortSignal) => { calls++; live++; peak = Math.max(peak, live); signals.push(signal); return new Promise(r => releases.push(() => { live--; r(valid(text)); })); });
  const pending = s.start(); await tick(); assert.equal(calls, 3); s.cancel(); assert.ok(signals.every(x => x.aborted)); await pending; for (const release of releases.splice(0)) release(); await tick();
  assert.equal(calls, 3); assert.equal(peak, 3); assert.equal(s.getSnapshot().running, false); assert.equal(exact(s), six); assert.ok(s.getSnapshot().parts.every((p: { status: string }) => p.status === "idle"));
  const reopened = s.start(); await tick(); assert.equal(calls, 6); for (const release of releases.splice(0)) release(); await tick(); for (const release of releases.splice(0)) release(); await reopened; assert.equal(engine.syntaxSummary(s.getSnapshot()).kind, "complete");
  const other = engine.createSyntaxSession("New source.", async () => valid("New source.")); await other.start(); assert.notEqual(other.getSnapshot().sourceKey, s.getSnapshot().sourceKey); assert.equal(exact(other), "New source.");
});
await test("T4 headers/body hang deadline20s: timers cleaned, no automatic retry", async () => {
  let fire: (() => void) | undefined, timers = 0, calls = 0, signal: AbortSignal | undefined;
  const s = engine.createSyntaxSession("Hello world.", (_: string, sig: AbortSignal) => { calls++; signal = sig; return new Promise(() => {}); }, { set: (fn: () => void, ms: number) => { assert.equal(ms, 20000); timers++; fire = fn; return 1; }, clear: () => { timers--; } });
  const pending = s.start(); await tick(); fire!(); await pending; assert.equal(timers, 0); assert.equal(calls, 1); assert.ok(signal!.aborted); assert.equal(engine.syntaxSummary(s.getSnapshot()).kind, "error"); assert.match(s.getSnapshot().parts[0].error, /20 detik/);
});
await test("T4 StrictMode effect replay cancels scheduling before any discarded request", async () => {
  let calls = 0;
  const s = engine.createSyntaxSession(six, async (text: string) => { calls++; return valid(text); });
  const discarded = s.start(); s.cancel(); const live = s.start(); await Promise.all([discarded, live]);
  assert.equal(calls, 6); assert.equal(engine.syntaxSummary(s.getSnapshot()).kind, "complete");
});
await test("color coverage: seven roles accepted, unknown rejected, cache version bumped, text preserved", () => {
  const roles = ["Subject", "Verb", "Object", "Complement", "Modifier", "Connector", "Other"];
  assert.deepEqual([...contract.SYNTAX_ROLES], roles);
  for (const role of roles) assert.ok(contract.parseSyntaxTokens({ tokens: [{ text: "x", role }] }), role);
  assert.equal(contract.parseSyntaxTokens({ tokens: [{ text: "x", role: "Adverb" }] }), null);
  assert.equal(contract.SYNTAX_CONTRACT_VERSION, "syntax-v4");
  assert.ok(engine.createSyntaxSession("Hi.").getSnapshot().sourceKey.startsWith("syntax-v4:"));
  const used = new Set(fixture.entries.flatMap((e: { tokens: { role: string }[] }) => e.tokens.map(t => t.role)));
  assert.ok(roles.every(r => used.has(r)));
  const e = fixture.entries[0], r = align.alignSyntax(e.text, e.tokens.map((t: { text: string; role: string }) => ({ word: t.text, role: t.role })));
  assert.equal(r.tokens.map((t: { word: string }) => t.word).join(""), e.text);
  assert.ok(r.tokens.some((t: { role: string }) => t.role === "Modifier") && r.tokens.some((t: { role: string }) => t.role === "Connector"));
});
await test("T3 object vs complement and one compound verb in the Pip sentence", () => {
  const tokens = fixture.entries[0].tokens as { text: string; role: string }[];
  const from = tokens.findIndex(t => t.text === "So");
  assert.deepEqual(tokens.slice(from).filter(t => t.role !== "Other").map(t => t.text + ":" + t.role),
    ["So:Connector", "I:Subject", "called:Verb", "myself:Object", "Pip:Complement", "and:Connector", "came to be called:Verb", "Pip:Complement"]);
});
await test("T6 golden has exact reconstruction, valid roles and no mandatory object", () => {
  for (const e of fixture.entries) { assert.ok(contract.parseSyntaxTokens({ tokens: e.tokens })); assert.equal(e.tokens.map((t: { text: string }) => t.text).join(""), e.text); assert.equal(align.alignSyntax(e.text, e.tokens.map((t: { text: string; role: string }) => ({ word: t.text, role: t.role }))).unmatched.length, 0); }
  for (const id of ["passive", "subordinate"]) assert.ok(fixture.entries.find((e: { id: string }) => e.id === id).tokens.every((t: { role: string }) => t.role !== "Object"));
});

const require = createRequire(import.meta.url);
const ts = require("typescript");
function load(file: string, stubs: Record<string, unknown>, extras: Record<string, unknown> = {}) {
  const exports = {};
  const js = ts.transpileModule(fs.readFileSync(path.join(repo, file), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(js, { exports, require: (n: string) => { if (n in stubs) return stubs[n]; throw Error("Unstubbed dependency " + n); }, Error, Request, Response, AbortSignal, console: { error: () => { throw Error("Unexpected raw diagnostic"); }, warn: () => {} }, ...extras }, { filename: file });
  return exports as Record<string, (...args: unknown[]) => Promise<Response>>;
}
class NextResponse extends Response { static json(v: unknown, opts: ResponseInit = {}) { return new NextResponse(JSON.stringify(v), { ...opts, headers: { "content-type": "application/json", ...opts.headers } }); } }
class ProviderError extends Error { status?: number; constructor(message: string, status?: number) { super(message); this.status = status; } get retryable() { return this.status === undefined || this.status === 429 || this.status >= 500; } }
let calls = 0, answer: unknown = { content: JSON.stringify(valid("Hello world.")) }, thrown: unknown = null, auth: Response | null = null, limit: Response | null = null;
const api = load("app/api/highlight-syntax/route.ts", {
  "@/lib/ai/run": { runAI: async (_: string, params: { messages: { content: string }[] }, ctx: { singleAttempt: boolean; redactUsage: boolean }) => { calls++; assert.ok(ctx.singleAttempt && ctx.redactUsage); assert.doesNotMatch(params.messages[0].content, /Return a JSON array/); if (thrown) throw thrown; return answer; } },
  "@/lib/ai/providers/openai-compatible": { ProviderError }, "next/server": { NextResponse }, "@/lib/auth": { requireUser: async () => auth ?? { user: { id: "fixture-only" } } }, "@/lib/rate-limit": { checkRateLimit: async () => limit }, "@/lib/reader/syntax-contract": contract,
});
const post = (text: unknown) => api.POST(new Request("http://fixture/api/highlight-syntax", { method: "POST", body: JSON.stringify({ text }) }));
await test("T2 route invalid input before AI; auth and limit responses unchanged", async () => {
  for (const input of [null, 42, [], "", " ", "x".repeat(6001)]) assert.equal((await post(input)).status, typeof input === "string" && input.length > 6000 ? 413 : 400);
  assert.equal(calls, 0);
  for (const code of [401, 403]) { auth = NextResponse.json({ error: "fixture" }, { status: code }); assert.equal((await post("Hello")).status, code); } auth = null;
  for (const code of [429, 503]) { limit = NextResponse.json({ error: "fixture" }, { status: code, headers: { "Retry-After": "60" } }); const r = await post("Hello"); assert.equal(r.status, code); assert.equal(r.headers.get("Retry-After"), "60"); } limit = null;
});
await test("T2/T7 strict JSON format, schema, finish length and safe provider errors", async () => {
  for (const content of ["null", "[]", "{}", "```json\n{}\n```", "{broken", JSON.stringify({ tokens: [{ text: "x", role: "Bad" }] }), JSON.stringify(valid("x".repeat(12001)))]) { answer = { content }; assert.equal((await post("Hello")).status, 502); }
  for (const finishReason of ["length", "stop", undefined]) { answer = { content: JSON.stringify(valid("Hello")), finishReason }; assert.equal((await post("Hello")).status, finishReason === "length" ? 502 : 200); }
  for (const [error, status, code] of [[new ProviderError("400: Failed to validate JSON SECRET", 400), 502, "PROVIDER_FORMAT_ERROR"], [new ProviderError("503 SECRET", 503), 502, "UPSTREAM_UNAVAILABLE"], [new ProviderError("connection reset SECRET"), 502, "UPSTREAM_UNAVAILABLE"], [new ProviderError("Timeout"), 504, "TIMEOUT"]] as const) { thrown = error; const r = await post("Hello"); assert.equal(r.status, status); const b = await r.json(); assert.equal(b.code, code); assert.ok(!JSON.stringify(b).includes("SECRET")); } thrown = null;
});
await test("T7 shared provider exposes finish reason without changing content or requests", async () => {
  let requests = 0;
  const provider = load("lib/ai/providers/openai-compatible.ts", { "../capabilities": {} }, { fetch: async () => { requests++; return new Response(JSON.stringify({ choices: [{ finish_reason: "length", message: { content: "{}" } }] })); } });
  const r = await provider.chat({ baseUrl: "https://fixture.invalid", model: "fixture", messages: [] }) as unknown as { content: string; finishReason: string };
  assert.equal(r.content, "{}"); assert.equal(r.finishReason, "length"); assert.equal(requests, 1);
});
await test("T7 single attempt syntax; other features retain fallback; syntax usage redacted", async () => {
  let attempts = 0; const logs: Record<string, unknown>[] = [];
  const target = { apiKey: "fixture", trusted: true, model: "primary", providerId: "provider-fixture", providerName: "fixture" };
  const run = load("lib/ai/run.ts", { "./admin-client": { getServiceClient: () => ({ from: () => ({ insert: async (row: Record<string, unknown>) => { logs.push(row); } }) }) }, "./flags": { isFeatureOn: async () => true }, "./providers/openai-compatible": { ProviderError, chat: async () => { attempts++; if (attempts % 2) throw new ProviderError("SECRET raw provider", 503); return { content: "{}", finishReason: "stop" }; } }, "./resolve": { resolveFeature: async () => ({ primary: target, fallback: { ...target, model: "fallback" } }) }, "./url-guard": { assertSafeBaseUrl: async () => {} } });
  await assert.rejects(() => run.runAI("highlight-syntax", { messages: [] }, { userId: "private-user", singleAttempt: true, redactUsage: true }));
  assert.equal(attempts, 1); assert.equal(logs[0].user_id, null); assert.equal(logs[0].error, "UPSTREAM_ERROR");
  attempts = 0; logs.length = 0; const r = await run.runAI("another-feature", { messages: [] }, { userId: "existing-accounting" }) as unknown as { usedFallback: boolean; finishReason: string }; assert.equal(attempts, 2); assert.ok(r.usedFallback); assert.equal(r.finishReason, "stop"); assert.equal(logs[0].user_id, "existing-accounting");
});
console.log(`\n${passed} syntax scenarios passed;0 paid AI requests,0 database writes.`);
