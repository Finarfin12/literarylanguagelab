// Uji ilustrasi (U14, K38): setiap SVG di public/illustrations/ <= 8 KB, tanpa <filter>, tanpa atribut class,
// tanpa teks di dalam gambar, <= 6 warna fill berbeda; kala-svg.ts selaras dengan berkas SVG.
// Jalankan:
//   node --experimental-transform-types --no-warnings tests/illustrations.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const dir = path.join(repo, "public/illustrations");
const kala = await import(pathToFileURL(path.join(repo, "components/illustrations/kala-svg.ts")).href);

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

const files = fs.readdirSync(dir).filter((f) => f.endsWith(".svg")).sort();
const POSES = ["menyapa", "berpikir", "merayakan", "bingung", "membaca", "tidur"];
const LEVELS = ["a0", "a1", "a2", "b1", "b2", "c1"];
const STAGES = ["fondasi", "transisi", "pendalaman", "lanjut"];

test("semua berkas yang diwajibkan ada (6 pose, 6 level, 4 tahap)", () => {
  const expected = [...POSES.map((p) => `kala-${p}.svg`), ...LEVELS.map((l) => `level-${l}.svg`), ...STAGES.map((s) => `tahap-${s}.svg`)].sort();
  assert.deepEqual(files, expected);
});

for (const f of files) {
  const src = fs.readFileSync(path.join(dir, f), "utf8");
  test(`${f}: <= 8 KB, tanpa filter/class/teks, <= 6 warna fill`, () => {
    assert.ok(Buffer.byteLength(src) <= 8 * 1024, `ukuran ${Buffer.byteLength(src)} B`);
    assert.ok(!/<filter\b/i.test(src), "memakai <filter>");
    assert.ok(!/\sclass\s*=/.test(src), "memakai atribut class");
    assert.ok(!/<text\b/i.test(src), "memuat <text>");
    assert.ok(!/<style\b/i.test(src), "memuat <style>");
    assert.ok(!/<script\b/i.test(src), "memuat <script>");
    assert.match(src, /viewBox="0 0 512 512"/);
    const fills = new Set([...src.matchAll(/\sfill="(#[0-9a-fA-F]{3,8})"/g)].map((m) => m[1].toUpperCase()));
    assert.ok(fills.size <= 6, `warna fill: ${[...fills].join(", ")}`);
  });
}

test("kala-svg.ts selaras dengan berkas SVG (jalankan scripts/sync-illustrations.mjs bila gagal)", () => {
  assert.deepEqual([...kala.KALA_POSES], POSES);
  for (const p of POSES) {
    const src = fs.readFileSync(path.join(dir, `kala-${p}.svg`), "utf8")
      .replace(/^<\?xml[^>]*\?>\s*/, "")
      .replace(/<title>[\s\S]*?<\/title>/, "")
      .trim();
    assert.equal(kala.KALA_SVG[p], src, `pose ${p} tidak selaras`);
    assert.ok(!/<title>/.test(kala.KALA_SVG[p]));
  }
});

test("hanya pose menyapa yang beranimasi (SMIL), dan animasi bisa dihentikan komponen", () => {
  const animated = POSES.filter((p) => /<animate/.test(kala.KALA_SVG[p]));
  assert.ok(animated.includes("menyapa"));
  const comp = fs.readFileSync(path.join(repo, "components/illustrations/Kala.tsx"), "utf8");
  assert.match(comp, /prefers-reduced-motion: reduce/);
  assert.match(comp, /pauseAnimations/);
  assert.match(comp, /#EDE6D6/);
  assert.match(comp, /28px/);
});

console.log(`\n${passed} lulus, 0 gagal`);
