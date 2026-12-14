import { MORPHOSYNTAX_VERSION, type Language, type MorphosyntaxAnalysis, type SelectedWord } from "./contracts.ts";
import { validateAnalysis, validateDetailInput } from "./validation.ts";

export interface DetailState { actor: string | null; status: "idle" | "loading" | "ready" | "error"; analysis?: MorphosyntaxAnalysis; error?: string }
export function createDetailSession(source: string, language: Language, selected?: SelectedWord, send: typeof fetch = fetch) {
  let state: DetailState = { actor: null, status: "idle" };
  let epoch = 0;
  let controller: AbortController | undefined;
  const listeners = new Set<() => void>();
  const publish = (next: DetailState) => { state = next; for (const notify of listeners) notify(); };
  const cancel = () => { epoch++; controller?.abort(); controller = undefined; };
  return {
    getSnapshot: () => state,
    subscribe: (notify: () => void) => { listeners.add(notify); return () => { listeners.delete(notify); }; },
    setActor(actor: string | null) { if (actor === state.actor) return; cancel(); publish({ actor, status: "idle" }); },
    clear() { cancel(); publish({ actor: state.actor, status: "idle" }); },
    dispose: cancel,
    async request() {
      if (!state.actor || state.status === "loading") return;
      cancel();
      const ticket = epoch;
      const actor = state.actor;
      controller = new AbortController();
      const signal = controller.signal;
      publish({ actor, status: "loading" });
      try {
        validateDetailInput(source, language, selected);
        const response = await send("/api/parse-sentence", { method: "POST", signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: "detail", schemaVersion: MORPHOSYNTAX_VERSION, text: source, language, ...(selected ? { selected } : {}) }) });
        if (!response.ok) throw new Error("HTTP_ERROR");
        const raw = await response.text();
        if (new TextEncoder().encode(raw).length > 65536) throw new Error("OVERSIZE");
        const analysis = validateAnalysis(JSON.parse(raw), source, language, "generated");
        if (!signal.aborted && ticket === epoch && actor === state.actor) publish({ actor, status: "ready", analysis });
      } catch {
        if (!signal.aborted && ticket === epoch && actor === state.actor) publish({ actor, status: "error", error: "Analisis belum tersedia. Periksa pilihan kalimat, lalu coba lagi secara manual." });
      }
    },
  };
}
