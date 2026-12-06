// Pemanggil Datamuse di server: timeout 4 detik, cache 1 hari (Next fetch cache). Mengembalikan null bila gagal.
import { DATAMUSE_REVALIDATE_SECONDS, DATAMUSE_TIMEOUT_MS } from "./datamuse";

export async function datamuseGet(path: string): Promise<unknown | null> {
  try {
    const res = await fetch(`https://api.datamuse.com${path}`, {
      signal: AbortSignal.timeout(DATAMUSE_TIMEOUT_MS),
      next: { revalidate: DATAMUSE_REVALIDATE_SECONDS },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function datamuseGetAll(paths: string[]): Promise<(unknown | null)[]> {
  return Promise.all(paths.map(datamuseGet));
}
