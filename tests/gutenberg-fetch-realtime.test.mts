import assert from "node:assert/strict";
import { createServer } from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";
const { readGutenbergText } = await import(pathToFileURL(path.resolve(process.argv[2] ?? ".", "lib/gutenberg-fetch.ts")).href);
const counts = { headers: 0, body: 0 };
const timers = new Set<ReturnType<typeof setTimeout>>();
const server = createServer((req, res) => {
  const kind = req.url === "/headers" ? "headers" : "body";
  counts[kind]++;
  if (counts[kind] > 1) { res.end("fixture success"); return; }
  if (kind === "body") { res.writeHead(200); res.flushHeaders(); res.write("first chunk"); }
  const timer = setTimeout(() => { timers.delete(timer); res.end("too late"); }, 9000);
  timers.add(timer);
  res.on("close", () => { clearTimeout(timer); timers.delete(timer); });
});
await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
const address = server.address();
assert.ok(address && typeof address === "object");
try {
  await Promise.all((["headers", "body"] as const).map(async kind => {
    const started = performance.now();
    const result = await readGutenbergText("https://www.gutenberg.org/cache/epub/1400/pg1400.txt", {
      bookId: "1400", mode: "full", parse: (s: string) => s,
      runtime: { random: () => 0,
        // Only this test's own ephemeral server; never a private-network SSRF probe.
        fetch: (_: string, init: RequestInit) => fetch(`http://127.0.0.1:${address.port}/${kind}`, init),
      },
    });
    const duration = performance.now() - started;
    assert.equal(result.attempts, 2); assert.equal(result.requests, 2);
    assert.equal(result.value, "fixture success");
    assert.ok(duration >= 8000 && duration <= 8750, `${kind} scheduler duration ${duration}`);
    console.log(JSON.stringify({ scenario: kind, attempts: result.attempts, requests: result.requests, durationMs: duration }));
  }));
} finally {
  for (const timer of timers) clearTimeout(timer);
  timers.clear(); server.closeAllConnections();
  await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}
assert.equal(server.listening, false); assert.equal(timers.size, 0);
console.log("real-time 8s headers/body deadline PASS; server, sockets and timers closed");
