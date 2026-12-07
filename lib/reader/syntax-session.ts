import { segmentSyntax, type SyntaxSlice } from "./sentence-chunks.ts";
import { alignSyntax, type SyntaxToken } from "./syntax-align.ts";
import { parseSyntaxTokens, SYNTAX_CONTRACT_VERSION, SYNTAX_DEADLINE_MS } from "./syntax-contract.ts";

export type PartStatus = "idle" | "loading" | "success" | "limited" | "error" | "unsupported";
export interface SyntaxPart extends SyntaxSlice {
  status: PartStatus; tokens?: SyntaxToken[]; error?: string; canRetry?: boolean;
}
export interface SyntaxSnapshot { sourceKey: string; parts: SyntaxPart[]; running: boolean }
type Transport = (text: string, signal: AbortSignal) => Promise<unknown>;
export class SyntaxRequestError extends Error {
  readonly canRetry: boolean;
  constructor(message: string, canRetry = true) { super(message); this.canRetry = canRetry; }
}

export const requestSyntax: Transport = async (text, signal) => {
  const res = await fetch("/api/highlight-syntax", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }), signal,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // Never render arbitrary upstream text. Preserve auth/limit semantics with local copy.
    const messages: Record<number, string> = {
      401: "Sesi berakhir. Masuk kembali untuk menganalisis.", 403: "Akses analisis tidak diizinkan.",
      429: "Batas pemakaian tercapai. Tunggu sebelum mencoba lagi.",
      503: "Fitur analisis belum tersedia. Coba lagi nanti.", 413: "Bagian ini terlalu panjang untuk dianalisis.",
    };
    throw new SyntaxRequestError(messages[res.status] ?? "Analisis bagian ini gagal. Teks asli tetap tersedia.",
      typeof data?.canRetry === "boolean" ? data.canRetry : ![400, 401, 403, 413].includes(res.status));
  }
  return data;
};

/** Source-local cache. A new session (text/contract version) cannot receive stale responses. */
export function createSyntaxSession(text: string, transport: Transport = requestSyntax,
  timing = { set: (fn: () => void, ms: number) => setTimeout(fn, ms), clear: (id: ReturnType<typeof setTimeout>) => clearTimeout(id) }) {
  let generation = 0;
  let root: AbortController | null = null;
  let snapshot: SyntaxSnapshot = {
    sourceKey: SYNTAX_CONTRACT_VERSION + ":" + text,
    running: false,
    parts: segmentSyntax(text).map(s => ({ ...s, status: s.unsupported ? "unsupported" : "idle", error: s.unsupported ? "Kalimat melebihi 6.000 karakter; teks asli tetap tersedia." : undefined })),
  };
  const listeners = new Set<() => void>();
  const publish = (parts: SyntaxPart[], running: boolean) => {
    snapshot = { ...snapshot, parts, running }; listeners.forEach(fn => fn());
  };
  const cancel = () => {
    generation++; root?.abort(); root = null;
    publish(snapshot.parts.map(p => p.status === "loading" ? { ...p, status: "idle" } : p), false);
  };
  const run = async (retry: boolean) => {
    if (snapshot.running) return;
    const targets = snapshot.parts.flatMap((p, i) =>
      (retry ? (p.status === "error" || p.status === "limited") && p.canRetry : p.status === "idle") ? [i] : []);
    if (!targets.length) return;
    const myGeneration = ++generation;
    const action = new AbortController(); root = action;
    const valid = () => !action.signal.aborted && myGeneration === generation;
    publish(snapshot.parts.map((p, i) => targets.includes(i) ? { ...p, status: "loading", error: undefined } : p), true);
    let next = 0;
    const worker = async () => {
      while (valid() && next < targets.length) {
        const index = targets[next++];
        const part = snapshot.parts[index];
        const controller = new AbortController();
        const abort = () => controller.abort();
        action.signal.addEventListener("abort", abort, { once: true });
        let timedOut = false;
        const timer = timing.set(() => { timedOut = true; controller.abort(); }, SYNTAX_DEADLINE_MS);
        let rejectAbort: ((e: Error) => void) | undefined;
        const aborted = () => rejectAbort?.(new Error("ABORTED"));
        const interruption = new Promise<never>((_, reject) => { rejectAbort = reject; });
        controller.signal.addEventListener("abort", aborted, { once: true });
        let result: Partial<SyntaxPart>;
        try {
          // Deadline covers both response headers and JSON body, even a non-cooperative stub.
          const data = await Promise.race([transport(part.text, controller.signal), interruption]);
          const tokens = parseSyntaxTokens(data);
          if (!tokens) throw new SyntaxRequestError("Hasil analisis tidak valid. Coba lagi bagian ini.");
          const aligned = alignSyntax(part.text, tokens.map(t => ({ word: t.text, role: t.role })));
          result = { status: aligned.unmatched.length ? "limited" : "success", tokens: aligned.tokens,
            canRetry: aligned.unmatched.length > 0, error: aligned.unmatched.length ? "Sebagian token tidak cocok dengan sumber; analisis terbatas." : undefined };
        } catch (error) {
          result = { status: "error", error: timedOut ? "Analisis melewati batas 20 detik. Coba lagi bagian ini." :
            error instanceof SyntaxRequestError ? error.message : "Analisis bagian ini gagal. Teks asli tetap tersedia.",
            canRetry: error instanceof SyntaxRequestError ? error.canRetry : true };
        } finally {
          timing.clear(timer); action.signal.removeEventListener("abort", abort);
          controller.signal.removeEventListener("abort", aborted);
        }
        if (!valid()) return;
        publish(snapshot.parts.map((p, i) => i === index ? { ...p, ...result } : p), true);
      }
    };
    try {
      // React StrictMode may clean up/replay an effect in the same turn. Let cleanup
      // cancel scheduling before any provider request escapes that discarded effect.
      await Promise.resolve();
      if (valid()) await Promise.all(Array.from({ length: Math.min(3, targets.length) }, worker));
    }
    finally { if (valid()) { root = null; publish(snapshot.parts, false); } }
  };
  return { getSnapshot: () => snapshot, subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; },
    start: () => run(false), retry: () => run(true), cancel };
}

export function syntaxSummary(state: SyntaxSnapshot) {
  const count = (status: PartStatus) => state.parts.filter(p => p.status === status).length;
  const total = state.parts.length, success = count("success"), limited = count("limited");
  const failed = count("error") + count("unsupported");
  let kind = "idle", label = "Belum dianalisis.";
  if (state.running) { kind = "loading"; label = `Memproses: ${success + limited} dari ${total} bagian selesai.`; }
  else if (total && success === total) { kind = "complete"; label = "Semua bagian selesai secara teknis. Peran tetap perlu dibaca dalam konteks."; }
  else if (failed) { kind = success + limited ? "partial" : "error"; label = `${success + limited} dari ${total} bagian berhasil dianalisis; ${failed} bagian gagal atau tidak didukung.`; }
  else if (limited) { kind = "limited"; label = "Analisis terbatas: sebagian token tidak cocok dengan sumber."; }
  return { kind, label, total, success, limited, failed, canRetry: !state.running && state.parts.some(p => (p.status === "error" || p.status === "limited") && p.canRetry) };
}
