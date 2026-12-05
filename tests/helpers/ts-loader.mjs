// Hook resolusi modul untuk uji unit: izinkan impor relatif tanpa ekstensi (./schema) dan alias "@/..." seperti di Next.js.
// Dipasang oleh tests/helpers/setup.mts lewat node:module register(); tidak mengubah berkas aplikasi.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

let repo = process.cwd();
export function initialize(data) {
  if (data?.repo) repo = data.repo;
}

function tryFile(base) {
  for (const cand of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
    if (fs.existsSync(cand) && fs.statSync(cand).isFile()) return pathToFileURL(cand).href;
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const hit = tryFile(path.join(repo, specifier.slice(2)));
    if (hit) return { url: hit, shortCircuit: true };
  } else if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:") && !/\.[cm]?[jt]sx?$/.test(specifier)) {
    const hit = tryFile(path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier));
    if (hit) return { url: hit, shortCircuit: true };
  }
  // Paket "next" tidak punya exports untuk subpath tanpa ekstensi di ESM murni (next/headers -> next/headers.js).
  if (/^next\/[a-z-]+$/.test(specifier)) return nextResolve(`${specifier}.js`, context);
  return nextResolve(specifier, context);
}
