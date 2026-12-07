import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const repo = path.resolve(process.argv[2] ?? ".");
const read = (p: string) => fs.readFileSync(path.join(repo, p));
const svg = read("public/icon.svg").toString();
assert.match(svg, /viewBox="0 0 128 128"/);
assert.ok(svg.includes("#123D32") && svg.includes("#E5C682"));
assert.ok(!/<(?:script|image|foreignObject|style|use)\b|\b(?:href|onload)\s*=|data:|url\(/i.test(svg));
assert.equal(fs.existsSync(path.join(repo, "public/icon.png")), false, "one owner for /icon.png");
for (const [file, size] of [
  ["app/icon.png", 512], ["public/brand/literary-book-quill-v1-192.png", 192],
  ["public/brand/literary-book-quill-v1-512.png", 512],
  ["public/brand/literary-book-quill-v1-maskable-512.png", 512],
  ["public/brand/literary-book-quill-v1-apple-180.png", 180],
] as const) {
  const meta = await sharp(read(file)).metadata();
  assert.equal(meta.width, size); assert.equal(meta.height, size); assert.equal(meta.format, "png");
  console.log(`ok - ${file} ${size}x${size}`);
}
const ico = read("app/favicon.ico");
assert.equal(ico.readUInt16LE(0), 0); assert.equal(ico.readUInt16LE(2), 1); assert.equal(ico.readUInt16LE(4), 3);
for (const [i, size] of [16, 32, 48].entries()) {
  const start = 6 + i * 16;
  assert.equal(ico[start], size); assert.equal(ico[start + 1], size);
  const offset = ico.readUInt32LE(start + 12), length = ico.readUInt32LE(start + 8);
  assert.ok(offset >= 54 && offset + length <= ico.length);
  const meta = await sharp(ico.subarray(offset, offset + length)).metadata();
  assert.equal(meta.width, size); assert.equal(meta.height, size);
}
const { data, info } = await sharp(read("public/brand/literary-book-quill-v1-maskable-512.png")).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
let gold = 0; let furthest = 0;
for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
  const i = (y * info.width + x) * 4;
  assert.equal(data[i + 3], 255, "maskable background fully opaque");
  if (data[i] > 70 && data[i + 1] > 90 && data[i + 2] > 65) {
    gold++;
    furthest = Math.max(furthest, Math.hypot(x + 0.5 - 256, y + 0.5 - 256));
  }
}
assert.ok(gold > 1000); assert.ok(furthest < 204.8, `artwork radius ${furthest} must fit 80% safe circle`);
console.log(`ok - maskable gold pixels ${gold}, furthest radius ${furthest.toFixed(2)} < 204.8`);
const manifest = read("app/manifest.ts").toString();
for (const m of manifest.matchAll(/src:\s*'([^']+)'/g)) assert.ok(fs.existsSync(path.join(repo, "public", m[1])));
console.log("ok - ICO entries, SVG safety, maskable geometry, manifest assets and URL ownership");
