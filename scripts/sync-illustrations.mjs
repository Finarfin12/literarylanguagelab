// Menyalin isi 6 pose Kala dari public/illustrations/kala-*.svg ke components/illustrations/kala-svg.ts
// (string SVG tanpa judul dan tanpa deklarasi XML) agar komponen <Kala> bisa menyisipkannya inline dan
// mematikan animasi SMIL saat prefers-reduced-motion. tests/illustrations.test.mts memastikan keduanya selaras.
// Pakai: node scripts/sync-illustrations.mjs
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const POSES = ["menyapa", "berpikir", "merayakan", "bingung", "membaca", "tidur"];

export function inlineSvg(source) {
  return source
    .replace(/^<\?xml[^>]*\?>\s*/, "")
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .trim();
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const entries = POSES.map((p) => {
    const src = fs.readFileSync(path.join(root, "public/illustrations", `kala-${p}.svg`), "utf8");
    return `  ${p}: ${JSON.stringify(inlineSvg(src))},`;
  });
  const out = `// BERKAS HASIL: dibuat oleh scripts/sync-illustrations.mjs dari public/illustrations/kala-*.svg. Jangan diedit tangan.
export const KALA_POSES = ${JSON.stringify(POSES)} as const;
export type KalaPose = (typeof KALA_POSES)[number];

export const KALA_SVG: Record<KalaPose, string> = {
${entries.join("\n")}
};
`;
  fs.writeFileSync(path.join(root, "components/illustrations/kala-svg.ts"), out);
  console.log("ditulis components/illustrations/kala-svg.ts");
}
