import type { FetchTrace } from "../lib/gutenberg-fetch.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const repo = path.resolve(process.argv[2] ?? ".");
const { readGutenbergText, GUTENBERG_LIMITS: L, validateGutenbergTextUrl, validRetryAfter } = await import(pathToFileURL(path.join(repo, "lib/gutenberg-fetch.ts")).href);
const { parseGutenbergHeader } = await import(pathToFileURL(path.join(repo, "lib/book-blocks.ts")).href);
const url = "https://www.gutenberg.org/cache/epub/1400/pg1400.txt";
const encoder = new TextEncoder();
const matrix: unknown[] = [];

class Clock {
  time = 0;
  next = 0;
  tasks = new Map<number, { at: number; fn: () => void }>();
  set = (fn: () => void, ms: number) => { const id = ++this.next; this.tasks.set(id, { at: this.time + ms, fn }); return id; };
  clear = (id: number) => { this.tasks.delete(id); };
  async drive<T>(promise: Promise<T>): Promise<{ value?: T; error?: { code?: string } }> {
    let done = false;
    let result: { value?: T; error?: { code?: string } } = {};
    promise.then(value => { result = { value }; done = true; }, error => { result = { error }; done = true; });
    for (let turns = 0; !done && turns < 1000; turns++) {
      for (let i = 0; i < 100; i++) await Promise.resolve();
      if (done) break;
      const next = [...this.tasks].sort((a, b) => a[1].at - b[1].at)[0];
      assert.ok(next, "pending work must have a bounded timer");
      this.tasks.delete(next[0]); this.time = next[1].at; next[1].fn();
    }
    assert.ok(done, "scenario must terminate");
    for (let i = 0; i < 100; i++) await Promise.resolve();
    assert.equal(this.tasks.size, 0, "all helper and fixture timers cleaned");
    return result;
  }
}
type Plan = { status?: number; headers?: Record<string, string>; headerMs?: number;
  chunks?: Uint8Array[]; chunkMs?: number; hang?: boolean; reset?: boolean; readReset?: boolean; cancelHang?: boolean };
async function scenario(name: string, plans: Plan[], config: { mode?: "full" | "metadata"; code?: string;
  parse?: (s: string, c: Clock) => unknown; abortAt?: number; random?: number;
  attempts?: number; requests?: number; duration?: number; value?: unknown } = {}) {
  const c = new Clock(); const events: FetchTrace[] = []; const calls: string[] = [];
  const signals: AbortSignal[] = []; let opened = 0; let closed = 0; let cancelled = 0;
  const client = new AbortController();
  if (config.abortAt !== undefined) c.set(() => client.abort(), config.abortAt);
  const fakeFetch = (target: string, init: RequestInit) => {
    calls.push(target); const signal = init.signal!; signals.push(signal);
    assert.equal(init.redirect, "manual"); assert.equal(init.cache, "no-store");
    assert.ok(!target.includes("/files/"), "fallback must stay inactive");
    const plan = plans[Math.min(calls.length - 1, plans.length - 1)];
    return new Promise<Response>((resolve, reject) => {
      let headerTimer: number | undefined;
      const abort = () => { if (headerTimer) c.clear(headerTimer); reject(signal.reason); };
      signal.addEventListener("abort", abort, { once: true });
      const headers = () => {
        signal.removeEventListener("abort", abort);
        if (plan.reset) { reject(Object.assign(new Error("synthetic reset"), { code: "ECONNRESET" })); return; }
        let index = 0; let chunkTimer: number | undefined; let finished = false;
        const finish = () => { if (!finished) { finished = true; closed++; } if (chunkTimer) c.clear(chunkTimer); };
        opened++;
        const stream = new ReadableStream<Uint8Array>({
          pull(controller) {
            if (plan.readReset) { finish(); controller.error(Object.assign(new Error("reset body"), { code: "ECONNRESET" })); return; }
            if (plan.hang) return;
            const deliver = () => {
              if (finished) return;
              const chunk = (plan.chunks ?? [encoder.encode("fixture")])[index++];
              if (chunk) controller.enqueue(chunk); else { finish(); controller.close(); }
            };
            if (plan.chunkMs) return new Promise<void>(res => { chunkTimer = c.set(() => { deliver(); res(); }, plan.chunkMs!); });
            deliver();
          },
          cancel() { cancelled++; finish(); if (plan.cancelHang) return new Promise(() => {}); },
        }, { highWaterMark: 0 });
        resolve(new Response(stream, { status: plan.status ?? 200, headers: plan.headers }));
      };
      if (plan.headerMs) headerTimer = c.set(headers, plan.headerMs); else headers();
    });
  };
  const result = await c.drive<{ value: unknown; bytes: number; partial: boolean }>(readGutenbergText(url, {
    bookId: "1400", mode: config.mode ?? "full", signal: client.signal,
    parse: (s: string) => config.parse ? config.parse(s, c) : s,
    runtime: { now: () => c.time, wallNow: () => 0, random: () => config.random ?? 0,
      setTimer: c.set, clearTimer: c.clear, fetch: fakeFetch },
    trace: (event: FetchTrace) => events.push(event),
  }));
  if (config.code) assert.equal(result.error?.code, config.code, name);
  else { assert.equal(result.error, undefined, name); if (config.value !== undefined) assert.deepEqual(result.value?.value, config.value); }
  if (config.attempts !== undefined) assert.equal(events.at(-1)?.attempt, config.attempts, name);
  if (config.requests !== undefined) assert.equal(calls.length, config.requests, name);
  if (config.duration !== undefined) assert.equal(c.time, config.duration, name);
  assert.ok(c.time <= L.totalMs || name.includes("parse overrun"));
  assert.ok(calls.length <= 12); assert.ok(events.every(e => e.attempt <= 3 && e.redirects <= 3));
  assert.equal(opened, closed, "all opened bodies closed/cancelled");
  assert.ok(signals.every(s => s.aborted), "all attempt controllers disposed");
  matrix.push({ name, result: result.error?.code ?? "PASS", attempts: events.at(-1)?.attempt,
    requests: calls.length, redirects: events.map(e => e.redirects), durationMs: c.time,
    phases: events.map(e => e.phase), opened, closed, cancelled, timers: c.tasks.size, cache: "disabled fixture" });
  console.log(`ok - ${name}`);
  return result.value;
}

await scenario("headers beyond 8s", [{ headerMs: 9000 }], { code: "DEADLINE_EXCEEDED", attempts: 3, requests: 3, duration: 20000 });
await scenario("body beyond 8s", [{ chunkMs: 9000 }], { code: "DEADLINE_EXCEEDED", attempts: 3, duration: 20000 });
await scenario("body never ends", [{ hang: true }], { code: "DEADLINE_EXCEEDED", duration: 20000 });
await scenario("delayed chunks succeed", [{ chunks: [encoder.encode("a"), encoder.encode("b")], chunkMs: 1000 }], { value: "ab", duration: 3000 });
await scenario("abort body", [{ hang: true }], { abortAt: 123, code: "CLIENT_ABORTED", duration: 123, requests: 1 });
await scenario("abort headers", [{ headerMs: 9000 }], { abortAt: 123, code: "CLIENT_ABORTED", duration: 123 });
await scenario("abort backoff", [{ status: 503 }], { abortAt: 123, code: "CLIENT_ABORTED", duration: 123, requests: 1 });
await scenario("504 then success 1400", [{ status: 504 }, {}], { attempts: 2, requests: 2, duration: 250 });
await scenario("503 then success", [{ status: 503 }, {}], { attempts: 2, duration: 250 });
await scenario("network reset then success", [{ reset: true }, {}], { attempts: 2, requests: 2 });
await scenario("body reset then success", [{ readReset: true }, {}], { attempts: 2, requests: 2 });
for (const status of [408, 500, 502, 503, 504]) await scenario(`repeat ${status}`, [{ status }], { code: "UPSTREAM_UNAVAILABLE", attempts: 3, requests: 3, duration: 1000 });
for (const status of [401, 403, 404, 429]) await scenario(`no retry ${status}`, [{ status, headers: { "Retry-After": "120" } }], {
  code: status === 404 ? "BOOK_NOT_FOUND" : status === 429 ? "UPSTREAM_RATE_LIMITED" : "UPSTREAM_FORBIDDEN", requests: 1,
});
await scenario("jitter upper bound", [{ status: 503 }], { random: 1, code: "UPSTREAM_UNAVAILABLE", duration: 1200 });
await scenario("last attempt clipped to total budget", [{ headerMs: 7999, status: 503 }, { headerMs: 7999, status: 503 }, { headerMs: 4000 }], { code: "DEADLINE_EXCEEDED", duration: 20000 });
await scenario("content length rejected", [{ headers: { "Content-Length": String(L.fullBytes + 1) } }], { code: "TEXT_TOO_LARGE", requests: 1 });
await scenario("chunked bytes above cap", [{ chunks: [new Uint8Array(L.fullBytes + 1)] }], { code: "TEXT_TOO_LARGE", requests: 1 });
// Three-byte UTF-8 permits exactly 16 MiB without exceeding the 6M character cap.
const exact = encoder.encode("€".repeat(Math.floor(L.fullBytes / 3)) + "x");
assert.equal(exact.length, L.fullBytes);
await scenario("exact byte cap", [{ chunks: [exact] }], { parse: s => s.length, value: Math.floor(L.fullBytes / 3) + 1 });
await scenario("character cap plus one", [{ chunks: [encoder.encode("x".repeat(L.characters + 1))] }], { code: "TEXT_TOO_LARGE" });
for (const status of [200, 206]) {
  const v = await scenario(`metadata ${status} Range cap`, [{ status, chunks: [encoder.encode("a".repeat(8191) + "€tail")] }], { mode: "metadata", parse: s => s.length, value: 8191 });
  assert.equal(v?.bytes, 8192); assert.equal(v?.partial, true);
}
await scenario("metadata no end marker", [{ chunks: [encoder.encode("Title: Fixture\nAuthor: Writer\n")] }], { mode: "metadata", parse: s => parseGutenbergHeader(s), value: { title: "Fixture", author: "Writer" } });
await scenario("metadata unknown remains null", [{ chunks: [encoder.encode("header not available")] }], { mode: "metadata", parse: s => parseGutenbergHeader(s), value: { title: null, author: null } });
await scenario("metadata malformed UTF8", [{ chunks: [new Uint8Array([0xff])] }], { mode: "metadata", code: "INVALID_TEXT" });
await scenario("full incomplete UTF8 EOF", [{ chunks: [new Uint8Array([0xe2])] }], { code: "INVALID_TEXT" });
await scenario("empty body", [{ chunks: [] }], { code: "INVALID_TEXT" });
await scenario("parse overrun", [{}], { parse: (_, c) => { c.time = 20001; return "late"; }, code: "DEADLINE_EXCEEDED", requests: 1 });
await scenario("parse exception", [{}], { parse: () => { throw new Error("synthetic"); }, code: "INVALID_TEXT", requests: 1 });
await scenario("cancel never resolves bounded", [{ status: 503, cancelHang: true }], { code: "UPSTREAM_UNAVAILABLE", duration: 1000 });
const redirect = { status: 302, headers: { location: "/ebooks/1400.txt.utf-8" } };
await scenario("redirect loop limit", [redirect], { code: "INVALID_URL", requests: 4 });
await scenario("redirect forbidden never fetched", [{ status: 302, headers: { location: "https://127.0.0.1/private" } }], { code: "INVALID_URL", requests: 1 });
await scenario("redirect ID mismatch never fetched", [{ status: 302, headers: { location: "/cache/epub/48023/pg48023.txt" } }], { code: "INVALID_URL", requests: 1 });
await scenario("redirect doesn't reset timer", [{ ...redirect, headerMs: 5000 }, { headerMs: 4000 }, { ...redirect, headerMs: 5000 }, { headerMs: 4000 }, { ...redirect, headerMs: 5000 }, { headerMs: 4000 }], { code: "DEADLINE_EXCEEDED", duration: 20000, requests: 5 });
await scenario("12 request ceiling", [redirect, redirect, redirect, { status: 503 }, redirect, redirect, redirect, { status: 503 }, redirect, redirect, redirect, {}], { requests: 12, attempts: 3 });
for (const bad of ["http://www.gutenberg.org/cache/epub/1400/pg1400.txt", "https://user@www.gutenberg.org/cache/epub/1400/pg1400.txt", "https://www.gutenberg.org:444/cache/epub/1400/pg1400.txt", "https://127.0.0.1/x", "https://192.168.0.1/x", "https://evil.gutenberg.org/cache/epub/1400/pg1400.txt", "https://www.gutenberg.org/files/1400/1400-0.txt", url + "?x=1", url + "#x"]) {
  assert.throws(() => validateGutenbergTextUrl(bad, "1400"), { code: "INVALID_URL" });
}
assert.equal(validRetryAfter("120", 0), "120"); assert.equal(validRetryAfter("garbage", 0), undefined);
assert.equal(validRetryAfter("-1", 0), undefined); assert.equal(validRetryAfter("1.5", 0), undefined);
assert.equal(validRetryAfter("Thu, 01 Jan 1970 00:00:01 GMT", 0), "Thu, 01 Jan 1970 00:00:01 GMT");
assert.equal(validRetryAfter("Thu, 01 Jan 1970 00:00:01 GMT", 2000), undefined);

// Real local timing, no external network or server. Transport honours abort through helper cancel.
const realStart = performance.now(); let realCancelled = 0;
const abort = new AbortController(); const realTimer = setTimeout(() => abort.abort(), 30);
try {
  await assert.rejects(readGutenbergText(url, { bookId: "1400", mode: "full", signal: abort.signal, parse: (s: string) => s,
    runtime: { fetch: async () => new Response(new ReadableStream({ cancel() { realCancelled++; } })) } }), { code: "CLIENT_ABORTED" });
} finally { clearTimeout(realTimer); }
assert.equal(realCancelled, 1); assert.ok(performance.now() - realStart < 1000);
matrix.push({ name: "real clock abort", durationMs: performance.now() - realStart, requests: 1, cancelled: realCancelled });
if (process.env.GUTENBERG_TEST_REPORT) fs.writeFileSync(process.env.GUTENBERG_TEST_REPORT, JSON.stringify(matrix, null, 2));
console.log(`${matrix.length} scenarios passed; no external requests, DB, cache or paid AI.`);



