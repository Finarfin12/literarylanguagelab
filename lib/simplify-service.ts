// Hanya untuk route server; service role tidak pernah dikirim ke browser.
import { getServiceClient } from "./ai/admin-client";
import { runAI } from "./ai/run";
import { formatAITextResponse } from "./ai-output";
import { checkRateLimit } from "./rate-limit";
import type { CoreWordLite } from "./graded-check";
import type { ReaderLevel } from "./simplify-rules";
import { simplifyText } from "./simplify-engine";

let corePromise: Promise<CoreWordLite[]> | null = null;
async function loadCoreWords(): Promise<CoreWordLite[]> {
  const client = getServiceClient();
  if (!client) return [];
  const words: CoreWordLite[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await client.from("core_words").select("word,band,forms").order("word").range(from, from + 999);
    if (error) throw new Error("Kosakata Inti belum tersedia");
    words.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return words;
}
export async function simplifyForUser(text: string, level: ReaderLevel, userId: string) {
  const client = getServiceClient();
  return simplifyText(text, level, {
    readCache: async (key) => {
      if (!client) return null;
      const { data, error } = await client.from("simplified_paragraphs").select("simplified,level,coverage_pct,meets_target").match(key).maybeSingle();
      if (error || !data) return null; // Kompatibel sebelum migrasi dipasang.
      return { simplifiedText: data.simplified, level: data.level, coveragePct: data.coverage_pct, meetsTarget: data.meets_target, cached: true };
    },
    writeCache: async (key, result) => {
      if (!client) return;
      await client.from("simplified_paragraphs").upsert({ ...key, simplified: result.simplifiedText, coverage_pct: result.coveragePct, meets_target: result.meetsTarget });
    },
    coreWords: async () => {
      if (!corePromise) corePromise = loadCoreWords().then(words => { if (!words.length) corePromise = null; return words; }).catch(() => { corePromise = null; return []; });
      return corePromise;
    },
    limit: () => checkRateLimit(userId, "simplify-text"),
    generate: async (prompt, source) => {
      const response = await runAI("simplify-text", { messages: [{ role: "system", content: prompt }, { role: "user", content: source }], temperature: 0.3, max_tokens: 2048 }, { userId });
      return formatAITextResponse(response.content?.trim() ?? "");
    },
  });
}
