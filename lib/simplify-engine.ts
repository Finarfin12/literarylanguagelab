import { createHash } from "node:crypto";
import { checkGradedText, type CoreWordLite } from "./graded-check.ts";
import { buildSimplifyPrompt, SIMPLIFY_RULES_VERSION, type ReaderLevel } from "./simplify-rules.ts";

export interface SimplifyResult {
  simplifiedText: string;
  level: ReaderLevel;
  coveragePct: number | null;
  meetsTarget: boolean | null;
  cached: boolean;
}
export interface CacheKey { text_hash: string; level: ReaderLevel; rules_version: number }
export interface SimplifyDependencies {
  readCache: (key: CacheKey) => Promise<SimplifyResult | null>;
  writeCache: (key: CacheKey, result: SimplifyResult) => Promise<void>;
  coreWords: () => Promise<CoreWordLite[]>;
  generate: (prompt: string, text: string) => Promise<string>;
  limit: () => Promise<Response | null>;
}
/** Cache diperiksa sebelum kuota; retry paling banyak sekali, hasil cakupan terbaik dipakai. */
export async function simplifyText(text: string, level: ReaderLevel, deps: SimplifyDependencies, version = SIMPLIFY_RULES_VERSION): Promise<SimplifyResult | Response> {
  const key = { text_hash: createHash("sha256").update(text).digest("hex"), level, rules_version: version };
  const cached = await deps.readCache(key);
  if (cached && cached.level === level && cached.simplifiedText.trim()) return { ...cached, cached: true };
  const limited = await deps.limit();
  if (limited) return limited;
  const words = level === "C1" ? [] : await deps.coreWords();
  const first = await deps.generate(buildSimplifyPrompt(level), text);
  if (!first.trim()) throw new Error("Hasil penyederhanaan kosong");
  let best = first;
  let check = checkGradedText(best, level, words);
  if (check.meetsTarget === false) {
    try {
      const retry = await deps.generate(buildSimplifyPrompt(level, check.offListSample), text);
      const retryCheck = checkGradedText(retry, level, words);
      if (retry.trim() && (retryCheck.coveragePct ?? -1) > (check.coveragePct ?? -1)) {
        best = retry;
        check = retryCheck;
      }
    } catch { /* Hasil pertama tetap dapat dipakai bila penyedia gagal saat retry. */ }
  }
  const result: SimplifyResult = { simplifiedText: best, level, coveragePct: check.coveragePct, meetsTarget: check.meetsTarget, cached: false };
  await deps.writeCache(key, result);
  return result;
}
