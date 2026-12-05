// D1-D8: kontrak tampilan, kontras yang benar-benar dihitung dari token, batas gerak, dan halaman baca.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const repo = path.resolve(process.argv[2] ?? ".");
const read = (f: string) => fs.readFileSync(path.join(repo, f), "utf8");
const { isReaderPath } = await import(pathToFileURL(path.join(repo, "lib/reader-path.ts")).href);
for (const route of ["/read/text-1", "/gutenberg/42", "/gutenberg/ia-book?ocr=1", "/preview"]) assert.equal(isReaderPath(route), true);
for (const route of ["/dashboard", "/gutenberg", "/kata", "/belajar", "/menu"]) assert.equal(isReaderPath(route), false);
const css = read("app/globals.css");
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lum = (rgb: number[]) => rgb.map((v) => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const ratio = (a: number[], b: number[]) => (Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05);
const tokens = (block: string) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[\da-f]{6})\s*;/gi)].map((m) => [m[1], m[2]]));
for (const block of [css.match(/:root\s*\{([^}]+)\}/)![1], css.match(/\.dark\s*\{([^}]+)\}/)![1]]) {
  const t = tokens(block);
  for (const key of ["a0", "a1", "a2", "fondasi", "transisi", "pendalaman", "lanjut"]) {
    const color = rgb(t[`spine-${key}`]);
    assert.ok(ratio(rgb("#ffffff"), color) >= 4.5, key);
    assert.ok(ratio(rgb("#ffffff"), color.map((v) => v * .65)) >= 4.5, `badge ${key}`);
  }
  for (const [fg, bg] of [["on-now", "now"], ["brand-ink", "brand-tint"], ["muted-foreground", "background"]]) assert.ok(ratio(rgb(t[fg]), rgb(t[bg])) >= 4.5, `${fg}/${bg}`);
}
assert.match(css, /\.now-dot\s*\{ animation: lll-pulse 1\.4s ease-out 2/);
assert.match(css, /\.now-dot\s*\{ animation: none/);
assert.match(css, /\.book-spine:focus-visible/);
assert.match(read("components/illustrations/Kala.tsx"), /svg\.pauseAnimations\(\)/);
assert.match(read("components/learn/Bookshelf.tsx"), /aria-pressed=\{selected\}/);
assert.match(read("components/learn/LearningPath.tsx"), /aria-current=\{current \? "step"/);
assert.match(read("components/AnimatedPage.tsx"), /initial=\{false\}/);
console.log("LULUS: D1-D8, kontras semua punggung dan lencana AA di dua tema, fokus dan gerak terbatas.");
