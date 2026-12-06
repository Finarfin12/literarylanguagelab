// Parse aman dan pesan galat untuk lensa (docs/v6/26 butir 1 dan Simpan Kata).
// Tidak pernah melempar: masukan rusak → null.

export type MapKind = "center" | "synonym" | "antonym" | "related" | "meaning";
export interface MapNode { id: string; group: number; kind: MapKind }
export interface MapLink { source: string; target: string; value: number; kind: MapKind }
export interface MapData { nodes: MapNode[]; links: MapLink[] }

const KINDS = new Set<MapKind>(["center", "synonym", "antonym", "related", "meaning"]);
const MAX_NODES = 40;

function extractJson(raw: unknown, open: "{" | "["): unknown {
  if (raw && typeof raw === "object") return raw;
  if (typeof raw !== "string") return null;
  const close = open === "{" ? "}" : "]";
  const start = raw.indexOf(open);
  const end = raw.lastIndexOf(close);
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
}

const GROUP_BY_KIND: Record<MapKind, number> = { center: 0, synonym: 1, antonym: 2, related: 3, meaning: 4 };

export function parseSemanticMap(raw: unknown): MapData | null {
  const data = extractJson(raw, "{") as { nodes?: unknown; links?: unknown } | null;
  if (!data || typeof data !== "object" || !Array.isArray(data.nodes)) return null;
  const nodes: MapNode[] = [];
  const seen = new Set<string>();
  for (const n of data.nodes as unknown[]) {
    const id = typeof n === "string" ? n : n && typeof n === "object" ? (n as { id?: unknown }).id : null;
    if (typeof id !== "string" || !id.trim() || id.length > 60 || seen.has(id)) continue;
    const k = n && typeof n === "object" ? (n as { kind?: unknown }).kind : undefined;
    const kind: MapKind = typeof k === "string" && KINDS.has(k as MapKind) ? (k as MapKind) : "related";
    seen.add(id);
    nodes.push({ id, group: GROUP_BY_KIND[kind], kind });
    if (nodes.length >= MAX_NODES) break;
  }
  if (nodes.length === 0) return null;
  const links: MapLink[] = [];
  if (Array.isArray(data.links)) {
    for (const l of data.links as unknown[]) {
      if (!l || typeof l !== "object") continue;
      const { source, target, kind, value } = l as { source?: unknown; target?: unknown; kind?: unknown; value?: unknown };
      if (typeof source !== "string" || typeof target !== "string" || !seen.has(source) || !seen.has(target)) continue;
      const k: MapKind = typeof kind === "string" && KINDS.has(kind as MapKind) ? (kind as MapKind) : "related";
      links.push({ source, target, value: typeof value === "number" && Number.isFinite(value) ? value : 1, kind: k });
    }
  }
  return { nodes, links };
}

export function parseCollocations(raw: unknown): string[] | null {
  const data = extractJson(raw, "[");
  if (!Array.isArray(data)) return null;
  const out = data
    .map((x) => (typeof x === "string" ? x : x && typeof x === "object" ? (x as { phrase?: unknown }).phrase : null))
    .filter((x): x is string => typeof x === "string" && x.trim().length > 0 && x.length <= 80)
    .map((x) => x.trim());
  const unique = [...new Set(out)].slice(0, 12);
  return unique.length ? unique : null;
}

export type LookupErrorKind = "limit" | "unavailable" | "invalid" | "other";

export function lookupErrorKind(status: number): LookupErrorKind {
  if (status === 429) return "limit";
  if (status === 503) return "unavailable";
  return "other";
}

export function lookupErrorMessage(kind: LookupErrorKind): string {
  if (kind === "limit") return "Batas pemakaian AI tercapai. Coba lagi beberapa saat lagi.";
  if (kind === "unavailable") return "AI sedang tidak tersedia. Coba lagi nanti.";
  if (kind === "invalid") return "Hasil tidak bisa ditampilkan. Coba lagi.";
  return "Terjadi kesalahan saat menganalisis kata. Coba lagi.";
}

const RINGKAS = /^\s*RINGKAS\s*:\s*(.+?)\s*$/im;

/** Pisahkan baris "RINGKAS: ..." (definisi 1-2 kalimat) dari isi jawaban Fokus sastra. */
export function splitBrief(raw: string): { brief: string | null; body: string } {
  const m = RINGKAS.exec(raw);
  if (!m) return { brief: null, body: raw.trim() };
  const brief = m[1].replace(/[*_`]/g, "").trim().slice(0, 300);
  const body = raw.replace(m[0], "").replace(/^\s+/, "").trim();
  return { brief: brief || null, body };
}

/** Definisi untuk Simpan Kata: ringkas, bukan pesan galat atau seluruh Markdown. Null bila tidak ada yang layak disimpan. */
export function definitionForSave(input: { brief?: string | null; body?: string | null; error?: boolean }): string | null {
  if (input.error) return null;
  const brief = input.brief?.trim();
  if (brief) return brief.slice(0, 300);
  const body = (input.body ?? "").replace(/[#*_`>]/g, "").replace(/\s+/g, " ").trim();
  if (!body) return null;
  return body.slice(0, 300);
}
