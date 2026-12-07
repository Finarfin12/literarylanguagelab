"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { getCachedBook, saveBookToCache } from "@/utils/indexeddb";
import { iaIdFromReaderId } from "@/lib/internet-archive";
import { isPlaceholderMeta } from "@/lib/book-blocks";
import { checkedReaderJson, mayRetry, ReaderRequestError, type ReaderLoadError } from "@/lib/reader-load-error";

export type BookBlock = { type: "heading" | "paragraph" | "verse"; text: string };
export type BookMeta = { title: string; author: string };
const defaults = {
  fetch: ((...args) => globalThis.fetch(...args)) as typeof fetch,
  getCachedBook, saveBookToCache,
  storage: { getItem: (key: string) => localStorage.getItem(key), setItem: (key: string, value: string) => localStorage.setItem(key, value) },
};
export type BookLoadEnvironment = typeof defaults;
type BookState = { bookMeta: BookMeta; bookBlocks: BookBlock[]; loading: boolean; error: ReaderLoadError | null; cached: boolean; ocr: boolean };

export function useGutenbergBook(gutenbergId: string, paramTitle: string | null, paramAuthor: string | null, environment: BookLoadEnvironment = defaults) {
  const [state, setState] = useState<BookState>({ bookMeta: { title: paramTitle || "Loading...", author: paramAuthor || "Project Gutenberg" }, bookBlocks: [], loading: true, error: null, cached: false, ocr: false });
  const [revision, setRevision] = useState(0);
  const inFlight = useRef(true);
  const retry = useCallback(() => {
    if (!mayRetry(state.error, inFlight.current)) return;
    inFlight.current = true;
    setState(s => ({ ...s, loading: true, error: null }));
    setRevision(v => v + 1);
  }, [state.error]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    inFlight.current = true;
    const current = () => active && !controller.signal.aborted;
    const check = () => { if (!current()) throw new DOMException("Aborted", "AbortError"); };
    const publish = (update: Partial<BookState>) => { if (current()) setState(s => ({ ...s, ...update })); };
    const fetch: typeof globalThis.fetch = (input, init) => { check(); return environment.fetch(input, { ...init, signal: controller.signal }); };
    const save = (book: Parameters<typeof saveBookToCache>[0]) => { check(); void environment.saveBookToCache(book); };
    const iaIdent = iaIdFromReaderId(gutenbergId);
    const pgTextUrl = `https://www.gutenberg.org/cache/epub/${gutenbergId}/pg${gutenbergId}.txt`;
    const isPlaceholder = isPlaceholderMeta;

    async function fetchMeta(): Promise<BookMeta | null> {
      try {
        const response = await fetch(`/api/gutenberg/${gutenbergId}`);
        if (response.status === 429) await checkedReaderJson(response);
        if (!response.ok) return null;
        const meta = await response.json(); check();
        const author = meta.authors?.map((a: { name: string }) => a.name.split(",").reverse().join(" ").trim()).join(", ");
        return isPlaceholder(meta.title) ? null : { title: meta.title, author: author || "Unknown Author" };
      } catch (error) { check(); if (error instanceof ReaderRequestError) throw error; return null; }
    }
    async function fetchMetaFromHeader(): Promise<BookMeta | null> {
      if (iaIdent || !/^\d+$/.test(gutenbergId)) return null;
      try {
        const response = await fetch(`/api/gutenberg/text?url=${encodeURIComponent(pgTextUrl)}&meta=1`);
        if (response.status === 429) await checkedReaderJson(response);
        if (!response.ok) return null;
        const header = await response.json(); check();
        return isPlaceholder(header.title) ? null : { title: header.title, author: isPlaceholder(header.author) ? "Unknown Author" : header.author };
      } catch (error) { check(); if (error instanceof ReaderRequestError) throw error; return null; }
    }
    const resolveMeta = async (): Promise<BookMeta | null> => (await fetchMeta()) ?? (await fetchMetaFromHeader());
    async function loadBook() {
      try {
        publish({ loading: true, error: null, cached: false, ocr: false, bookBlocks: [] });
        const cachedData = await environment.getCachedBook(gutenbergId); check();
        if (cachedData) {
          let meta = { title: cachedData.title, author: cachedData.author };
          if (isPlaceholder(meta.title)) {
            const healed = paramTitle ? { title: paramTitle, author: paramAuthor || meta.author } : await resolveMeta();
            check();
            if (healed) { meta = healed; save({ ...cachedData, ...meta }); }
          }
          let ocr = false;
          if (iaIdent) try { ocr = environment.storage.getItem(`ia-ocr-${gutenbergId}`) === "1"; } catch { /* optional storage */ }
          publish({ bookMeta: meta, bookBlocks: cachedData.blocks as BookBlock[], cached: true, ocr });
          return;
        }
        let meta: BookMeta | null = paramTitle ? { title: paramTitle, author: paramAuthor || "Unknown Author" } : iaIdent ? await fetchMeta() : await resolveMeta();
        check();
        if (meta) publish({ bookMeta: meta });
        let textUrl = pgTextUrl, isOcr = false;
        if (iaIdent) {
          const info = await checkedReaderJson(await fetch(`/api/ia/${encodeURIComponent(iaIdent)}`)); check();
          textUrl = info.textUrl as string; isOcr = !!info.ocr;
          if (!meta) meta = { title: typeof info.title === "string" ? info.title : "Unknown Title", author: typeof info.author === "string" ? info.author : "Unknown Author" };
        }
        const data = await checkedReaderJson(await fetch(`/api/gutenberg/text?url=${encodeURIComponent(textUrl)}${iaIdent ? `&ocr=${isOcr ? 1 : 0}` : ""}`)); check();
        if (!Array.isArray(data.blocks) || !data.blocks.length || data.blocks.some(b => !b || typeof b !== "object" || !["heading", "paragraph", "verse"].includes(b.type) || typeof b.text !== "string")) {
          throw new ReaderRequestError({ code: "INVALID_TEXT", message: "Format teks buku tidak dapat dibaca.", canRetry: false, retryAt: null });
        }
        meta = meta ?? { title: isPlaceholder(typeof data.title === "string" ? data.title : null) ? "Unknown Title" : data.title as string,
          author: isPlaceholder(typeof data.author === "string" ? data.author : null) ? "Unknown Author" : data.author as string };
        const ocr = !!iaIdent && (!!data.ocr || isOcr);
        if (iaIdent) try { check(); environment.storage.setItem(`ia-ocr-${gutenbergId}`, ocr ? "1" : "0"); } catch { check(); }
        publish({ bookMeta: meta, bookBlocks: data.blocks as BookBlock[], ocr });
        save({ id: gutenbergId, ...meta, blocks: data.blocks as BookBlock[], cachedAt: Date.now() });
      } catch (error) {
        if (!current()) return;
        publish({ error: error instanceof ReaderRequestError ? error.detail : {
          code: "NETWORK_ERROR", message: "Koneksi belum tersedia. Periksa jaringan, lalu coba lagi.", canRetry: true, retryAt: null,
        } });
      } finally {
        if (current()) { inFlight.current = false; publish({ loading: false }); }
      }
    }
    void loadBook();
    return () => { active = false; controller.abort(); inFlight.current = false; };
  }, [gutenbergId, paramTitle, paramAuthor, environment, revision]);
  return { ...state, retry };
}
