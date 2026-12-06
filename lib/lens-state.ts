// Keadaan lensa kata di sidebar baca, tanpa React agar bisa diuji unit dengan respons sintetis (docs/v6/26).
// Tiga bug yang dijaga: (1) kalimat konteks tertinggal, (2) respons lama menimpa kata baru, (3) pesan galat tersimpan lewat Simpan Kata.
import { definitionForSave, lookupErrorKind, lookupErrorMessage, parseCollocations, parseSemanticMap, type MapData } from "./lens-safe";
import type { RhymeData } from "./datamuse";

export type ViewSource = "ai" | "ai-estimate" | "datamuse";

export type LensView =
  | { kind: "markdown"; text: string; brief: string | null; source: ViewSource }
  | { kind: "phonetics"; ipa: string | null; text: string; source: ViewSource }
  | { kind: "rhyme"; data: RhymeData; source: ViewSource }
  | { kind: "collocations"; phrases: string[]; adjectives: string[]; nouns: string[]; source: ViewSource }
  | { kind: "map"; data: MapData; source: ViewSource };

export type LensEntry =
  | { status: "loading" }
  | { status: "ok"; view: LensView }
  | { status: "error"; message: string; retryable: boolean };

export interface LensState {
  word: string | null;
  context: string;
  /** Naik tiap kali kata atau kalimat konteks berganti; respons dari epoch lama dibuang. */
  epoch: number;
  active: string;
  entries: Record<string, LensEntry>;
}

export type LensAction =
  | { type: "open"; epoch: number; word: string | null; context: string; lens: string }
  | { type: "select"; lens: string }
  | { type: "start"; lens: string; epoch: number }
  | { type: "done"; lens: string; epoch: number; view: LensView }
  | { type: "fail"; lens: string; epoch: number; message: string; retryable?: boolean };

export const initialLensState: LensState = { word: null, context: "", epoch: 0, active: "literary-focus", entries: {} };

export function lensReducer(state: LensState, action: LensAction): LensState {
  switch (action.type) {
    case "open":
      // Kata ATAU konteks baru: buang semua hasil lama (bug 1 dan 2).
      return { word: action.word, context: action.context, epoch: action.epoch, active: action.lens, entries: {} };
    case "select":
      return { ...state, active: action.lens };
    case "start":
      if (action.epoch !== state.epoch) return state;
      return { ...state, entries: { ...state.entries, [action.lens]: { status: "loading" } } };
    case "done":
      if (action.epoch !== state.epoch) return state;
      return { ...state, entries: { ...state.entries, [action.lens]: { status: "ok", view: action.view } } };
    case "fail":
      if (action.epoch !== state.epoch) return state;
      return { ...state, entries: { ...state.entries, [action.lens]: { status: "error", message: action.message, retryable: action.retryable ?? true } } };
  }
}

export type BuildResult = { ok: true; view: LensView } | { ok: false; message: string };

const invalid = (): BuildResult => ({ ok: false, message: lookupErrorMessage("invalid") });

/** Ubah respons /api/lookup (status + JSON) menjadi tampilan, atau pesan galat sesuai jenisnya. */
export function viewFromLookup(lens: string, status: number, json: unknown): BuildResult {
  if (status < 200 || status >= 300) return { ok: false, message: lookupErrorMessage(lookupErrorKind(status)) };
  const body = (json && typeof json === "object" ? json : {}) as { result?: unknown; brief?: unknown; ipa?: unknown; source?: unknown };
  const text = typeof body.result === "string" ? body.result : "";
  if (lens === "semantic-map") {
    const data = parseSemanticMap(text);
    return data ? { ok: true, view: { kind: "map", data, source: "ai-estimate" } } : invalid();
  }
  if (lens === "collocations") {
    const phrases = parseCollocations(text);
    return phrases ? { ok: true, view: { kind: "collocations", phrases, adjectives: [], nouns: [], source: "ai-estimate" } } : invalid();
  }
  if (!text.trim()) return invalid();
  if (lens === "phonetics") {
    const ipa = typeof body.ipa === "string" && body.ipa ? body.ipa : null;
    return { ok: true, view: { kind: "phonetics", ipa, text, source: ipa ? "datamuse" : "ai-estimate" } };
  }
  if (lens === "rhyme") return { ok: true, view: { kind: "markdown", text, brief: null, source: "ai-estimate" } };
  const brief = typeof body.brief === "string" && body.brief.trim() ? body.brief.trim() : null;
  return { ok: true, view: { kind: "markdown", text, brief, source: "ai" } };
}

/** Ubah respons /api/lexicon menjadi tampilan; null bila data kosong/rusak sehingga pemanggil jatuh ke AI berlabel perkiraan. */
export function viewFromLexicon(lens: string, word: string, status: number, json: unknown): LensView | null {
  if (status < 200 || status >= 300 || !json || typeof json !== "object") return null;
  const data = (json as { data?: unknown }).data;
  if (!data || typeof data !== "object") return null;
  if (lens === "rhyme") {
    const d = data as Partial<RhymeData>;
    if (!Array.isArray(d.perfect) || !Array.isArray(d.near)) return null;
    if (d.perfect.length === 0 && d.near.length === 0) return null;
    return { kind: "rhyme", data: { perfect: d.perfect, near: d.near }, source: "datamuse" };
  }
  if (lens === "collocations") {
    const d = data as { adjectives?: unknown; nouns?: unknown };
    const adjectives = Array.isArray(d.adjectives) ? d.adjectives.filter((x): x is string => typeof x === "string") : [];
    const nouns = Array.isArray(d.nouns) ? d.nouns.filter((x): x is string => typeof x === "string") : [];
    if (!adjectives.length && !nouns.length) return null;
    const phrases = [...adjectives.slice(0, 5).map((a) => `${a} ${word}`), ...nouns.slice(0, 5).map((n) => `${word} ${n}`)];
    return { kind: "collocations", phrases, adjectives, nouns, source: "datamuse" };
  }
  if (lens === "semantic-map") {
    const map = parseSemanticMap(data);
    return map && map.nodes.length > 1 ? { kind: "map", data: map, source: "datamuse" } : null;
  }
  return null;
}

/** Definisi untuk Simpan Kata: hanya dari hasil Fokus sastra yang berhasil. Galat/pesan kesalahan tidak pernah dikembalikan. */
export function savableDefinition(state: LensState): string | null {
  const entry = state.entries["literary-focus"];
  if (!entry || entry.status !== "ok" || entry.view.kind !== "markdown") return null;
  return definitionForSave({ brief: entry.view.brief, body: entry.view.text });
}

export function viewLabel(source: ViewSource, kind: LensView["kind"]): string {
  if (kind === "phonetics" && source === "datamuse") return "IPA dari data Datamuse; penjelasan berbantuan AI.";
  if (source === "datamuse") return "Sumber: data Datamuse";
  if (source === "ai-estimate") return "Perkiraan AI (data kamus tidak tersedia). Cek kembali bila penting.";
  return "Berbantuan AI. Cek kembali bila penting.";
}
