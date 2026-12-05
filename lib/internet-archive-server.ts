// Akses server ke archive.org (A6): timeout 8 detik, cache dalam memori, User-Agent generik tanpa data pribadi.
// Hanya untuk route di server. Pencarian di-cache 5 menit, metadata 1 jam.
import { IA_USER_AGENT } from "@/lib/internet-archive";

export const IA_TIMEOUT_MS = 8000;
const SEARCH_TTL = 5 * 60 * 1000;
const META_TTL = 60 * 60 * 1000;
const CACHE_MAX = 300;
const cache = new Map<string, { at: number; ttl: number; data: unknown }>();

function cacheGet<T>(key: string): T | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > hit.ttl) {
    cache.delete(key);
    return null;
  }
  return hit.data as T;
}

function cacheSet(key: string, ttl: number, data: unknown) {
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { at: Date.now(), ttl, data });
}

export async function iaFetch(url: string, accept = "application/json"): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), IA_TIMEOUT_MS);
  try {
    return await fetch(url, { headers: { Accept: accept, "User-Agent": IA_USER_AGENT }, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** Hasil pencarian IA (cache 5 menit). Melempar galat bila IA gagal (pemanggil memberi pesan ramah). */
export async function iaSearchCached(url: string): Promise<{ response: { docs?: unknown[]; numFound?: number } }> {
  const hit = cacheGet<{ response: { docs?: unknown[]; numFound?: number } }>(`s:${url}`);
  if (hit) return hit;
  const res = await iaFetch(url);
  if (!res.ok) throw new Error(`IA ${res.status}`);
  const data = (await res.json()) as { response: { docs?: unknown[]; numFound?: number } };
  cacheSet(`s:${url}`, SEARCH_TTL, data);
  return data;
}

/** Metadata item IA (cache 1 jam). null bila item tidak ada; melempar galat bila IA gagal. */
export async function iaMetadataCached(id: string): Promise<{ metadata?: Record<string, unknown>; files?: { name: string; format?: string; size?: string }[] } | null> {
  const key = `m:${id}`;
  const hit = cacheGet<{ metadata?: Record<string, unknown>; files?: { name: string; format?: string; size?: string }[] } | { missing: true }>(key);
  if (hit) return "missing" in hit ? null : hit;
  const res = await iaFetch(`https://archive.org/metadata/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error(`IA ${res.status}`);
  const data = (await res.json()) as { metadata?: Record<string, unknown>; files?: { name: string; format?: string; size?: string }[] };
  if (!data || !data.metadata) {
    cacheSet(key, META_TTL, { missing: true });
    return null;
  }
  cacheSet(key, META_TTL, data);
  return data;
}
