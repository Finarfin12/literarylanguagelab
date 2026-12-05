// Uji seed lewat server HTTP lokal: klien Supabase sungguhan, tanpa kredensial atau database produksi.
import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import path from "node:path";
import fs from "node:fs";
const repo = path.resolve(process.argv[2] ?? ".");
const calls: { method: string; table: string; slug: string | null; body: Record<string, unknown> | Record<string, unknown>[] }[] = [];
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url!, "http://127.0.0.1");
  let raw = "";
  for await (const chunk of req) raw += chunk;
  calls.push({ method: req.method!, table: url.pathname.split("/").pop()!, slug: url.searchParams.get("slug"), body: JSON.parse(raw) });
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end("[]");
});
await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
try {
  const host = `127.0.0.1:${(server.address() as { port: number }).port}`;
  const child = spawn(process.execPath, ["scripts/apply-cefr-mapping.mts", "--apply", "--confirm-host", host], {
    cwd: repo, env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: `http://${host}`, SUPABASE_SERVICE_ROLE_KEY: "fixture-only" }, stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", (s) => output += s);
  child.stderr.on("data", (s) => output += s);
  const exit = await new Promise((resolve) => child.on("exit", resolve));
  assert.equal(exit, 0, output);
  const mapping = JSON.parse(fs.readFileSync(path.join(repo, "content/cefr/mapping.json"), "utf8"));
  const lessons = calls.filter((c) => c.table === "study_lessons");
  const units = calls.filter((c) => c.table === "course_units");
  assert.equal(lessons.length, 150);
  assert.equal(units.length, 12);
  assert.equal(calls.filter((c) => c.table === "cefr_descriptors").flatMap((c) => c.body).length, 94);
  assert.equal(calls.length, 164); // dua batch bank, 150 PATCH pelajaran, 12 PATCH unit
  for (const [rows, expected] of [[lessons, mapping.lessons], [units, mapping.units]] as const) {
    assert.deepEqual(rows.map((c) => c.slug?.replace(/^eq\./, "")).sort(), Object.keys(expected).sort());
    assert.ok(rows.every((c) => c.method === "PATCH"));
    for (const c of rows) assert.ok(!/body_md|objectives|summary_md|sources|"task"/.test(JSON.stringify(c.body)));
  }
  console.log("LULUS: seed HTTP lokal, 150 pelajaran + 12 unit + 94 deskriptor; tidak ada kolom isi ditulis.");
} finally {
  await new Promise<void>((resolve, reject) => server.close((e) => e ? reject(e) : resolve()));
}
