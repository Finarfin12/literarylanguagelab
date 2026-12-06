// Pembantu Datamuse (docs/v6/26 butir 4). Dokumentasi resmi: https://www.datamuse.com/api/
// Parameter yang dipakai (diperiksa pada dokumentasi dan panggilan nyata 2026-12-06):
//   md=r + ipa=1 → tags "ipa_pron:..."; rel_rhy/rel_nry → rima sempurna/mendekati (numSyllables otomatis);
//   rel_jjb = kata sifat yang sering menyifati kata benda ini; rel_jja = kata benda yang sering disifati kata sifat ini;
//   rel_syn, rel_ant, rel_trg, ml. Catatan: mulai 1 Februari 2027 Datamuse mewajibkan API key (100.000 permintaan/hari);
//   sampai saat itu tanpa key. Gagal/timeout → lensa memakai AI berlabel "perkiraan AI".

export const DATAMUSE_TIMEOUT_MS = 4000;
export const DATAMUSE_REVALIDATE_SECONDS = 24 * 60 * 60;

export type LexiconKind = "pronunciation" | "rhyme" | "collocations" | "semantic" | "synonyms";

export const LEXICON_KINDS: LexiconKind[] = ["pronunciation", "rhyme", "collocations", "semantic", "synonyms"];

export function isLexiconKind(v: unknown): v is LexiconKind {
  return typeof v === "string" && (LEXICON_KINDS as string[]).includes(v);
}

/** Kata aman untuk query: huruf, spasi, tanda hubung, apostrof; maksimal 60 karakter; huruf kecil. */
export function sanitizeLexiconWord(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const w = raw.replace(/[’‘]/g, "'").trim().replace(/\s+/g, " ").toLowerCase();
  if (!w || w.length > 60) return null;
  return /^[a-z][a-z' -]*$/.test(w) ? w : null;
}

export const isSingleWord = (w: string) => !w.includes(" ");

const enc = encodeURIComponent;

/** Daftar path Datamuse untuk satu jenis data. */
export function lexiconPaths(kind: LexiconKind, word: string): string[] {
  const q = enc(word);
  switch (kind) {
    case "pronunciation":
      return [`/words?sp=${q}&md=r&ipa=1&max=3`];
    case "rhyme":
      return [`/words?rel_rhy=${q}&max=60`, `/words?rel_nry=${q}&max=60`];
    case "collocations":
      return [`/words?rel_jjb=${q}&max=12`, `/words?rel_jja=${q}&max=12`];
    case "semantic":
      return [`/words?ml=${q}&max=8`, `/words?rel_syn=${q}&max=8`, `/words?rel_ant=${q}&max=6`, `/words?rel_trg=${q}&max=8`];
    case "synonyms":
      return [`/words?rel_syn=${q}&max=12`, `/words?ml=${q}&max=12`];
  }
}

type DmItem = { word?: unknown; numSyllables?: unknown; tags?: unknown };

function items(json: unknown): { word: string; syllables: number | null; tags: string[] }[] {
  if (!Array.isArray(json)) return [];
  const out: { word: string; syllables: number | null; tags: string[] }[] = [];
  for (const it of json as DmItem[]) {
    if (!it || typeof it.word !== "string" || !it.word.trim()) continue;
    out.push({
      word: it.word,
      syllables: typeof it.numSyllables === "number" ? it.numSyllables : null,
      tags: Array.isArray(it.tags) ? (it.tags as unknown[]).filter((t): t is string => typeof t === "string") : [],
    });
  }
  return out;
}

/** IPA dari data untuk kata persis itu; null bila tidak ada (kata langka/frasa) supaya AI memberi label perkiraan. */
export function mapIpa(json: unknown, word: string): string | null {
  const hit = items(json).find((i) => i.word.toLowerCase() === word.toLowerCase());
  const tag = hit?.tags.find((t) => t.startsWith("ipa_pron:"));
  const ipa = tag?.slice("ipa_pron:".length).trim();
  return ipa ? ipa : null;
}

export interface RhymeGroup { syllables: number; words: string[] }
export interface RhymeData { perfect: RhymeGroup[]; near: RhymeGroup[] }

function groupBySyllables(list: { word: string; syllables: number | null }[], skip: Set<string>, max: number): RhymeGroup[] {
  const groups = new Map<number, string[]>();
  let n = 0;
  for (const it of list) {
    const w = it.word.toLowerCase();
    if (skip.has(w) || !/^[a-z' -]+$/.test(w)) continue;
    const s = it.syllables ?? 0;
    const arr = groups.get(s) ?? [];
    if (arr.length >= 12) continue;
    arr.push(it.word);
    groups.set(s, arr);
    skip.add(w);
    if (++n >= max) break;
  }
  return [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([syllables, words]) => ({ syllables, words }));
}

export function mapRhymes(perfectJson: unknown, nearJson: unknown, word: string): RhymeData {
  const skip = new Set([word.toLowerCase()]);
  const perfect = groupBySyllables(items(perfectJson), skip, 36);
  const near = groupBySyllables(items(nearJson), skip, 36);
  return { perfect, near };
}

export interface CollocationData { adjectives: string[]; nouns: string[] }

export function mapCollocations(jjbJson: unknown, jjaJson: unknown): CollocationData {
  const clean = (json: unknown) => items(json).map((i) => i.word).filter((w) => /^[A-Za-z' -]+$/.test(w)).slice(0, 8);
  return { adjectives: clean(jjbJson), nouns: clean(jjaJson) };
}

/** Peta makna: node pusat + hubungan berjenis (makna, sinonim, lawan kata, asosiasi), tanpa duplikat. */
export function mapSemantic(word: string, mlJson: unknown, synJson: unknown, antJson: unknown, trgJson: unknown) {
  const center = word.toLowerCase();
  const nodes: { id: string; group: number; kind: string }[] = [{ id: center, group: 0, kind: "center" }];
  const links: { source: string; target: string; value: number; kind: string }[] = [];
  const seen = new Set([center]);
  const GROUP: Record<string, number> = { synonym: 1, antonym: 2, related: 3, meaning: 4 };
  const add = (json: unknown, kind: string, max: number) => {
    let n = 0;
    for (const it of items(json)) {
      const w = it.word.toLowerCase();
      if (seen.has(w) || !/^[a-z' -]+$/.test(w)) continue;
      seen.add(w);
      nodes.push({ id: w, group: GROUP[kind], kind });
      links.push({ source: center, target: w, value: 1, kind });
      if (++n >= max) break;
    }
  };
  add(synJson, "synonym", 6);
  add(antJson, "antonym", 4);
  add(trgJson, "related", 6);
  add(mlJson, "meaning", 6);
  return { nodes, links };
}

export function mapSynonymCandidates(synJson: unknown, mlJson: unknown, word: string): string[] {
  const seen = new Set([word.toLowerCase()]);
  const out: string[] = [];
  for (const it of [...items(synJson), ...items(mlJson)]) {
    const w = it.word.toLowerCase();
    if (seen.has(w) || !/^[a-z' -]+$/.test(w)) continue;
    seen.add(w);
    out.push(it.word);
    if (out.length >= 10) break;
  }
  return out;
}
