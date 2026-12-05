"use client";

// Menu pencarian: Ctrl/Cmd+K, tombol "/" atau tombol Cari di bilah atas dan sidebar.
// Dua mode: "Fitur" (nama, keterangan, dan kata kunci semua fitur, lib/feature-search.ts, menghormati flag Kursus/Modul)
// dan "Materi" (v6, K18: judul dan isi unit Kursus Dasar dan pelajaran Modul Belajar lewat /api/materi/search). Tab mengganti mode.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Loader2, Search, X } from "lucide-react";
import { buildFeatureIndex, searchFeatures, visibilityFilter } from "@/lib/feature-search";
import { MATERIAL_QUERY_MIN, type MaterialHit } from "@/lib/material-search";
import { useCourseVisible, useStudyVisible } from "@/components/CourseVisibility";

export const OPEN_SEARCH_EVENT = "lll:open-search";

export type SearchMode = "fitur" | "materi";

/** Dipanggil tombol mana pun untuk membuka menu pencarian; `mode` memilih tab awal. */
export function openFeatureSearch(mode?: unknown) {
  // Boleh dipasang langsung sebagai onClick (argumennya event), jadi hanya "materi" yang dianggap pilihan mode.
  window.dispatchEvent(new CustomEvent(OPEN_SEARCH_EVENT, { detail: { mode: mode === "materi" ? "materi" : "fitur" } }));
}

const SUGGESTED_PATHS = ["/belajar", "/kata", "/gutenberg", "/tools/a-z-dictionary", "/review", "/kursus", "/modul", "/translation-workspace", "/latihan-membaca", "/help"];

function isTypingTarget(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  if (!el) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

type Row = { key: string; name: string; description: string; section: string; path: string };

export default function FeatureSearch() {
  const router = useRouter();
  const courseVisible = useCourseVisible();
  const studyVisible = useStudyVisible();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<SearchMode>("fitur");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [material, setMaterial] = useState<{ q: string; items: MaterialHit[]; state: "loading" | "done" | "error" } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const index = useMemo(() => buildFeatureIndex(), []);
  const isVisible = useMemo(() => visibilityFilter(courseVisible, studyVisible), [courseVisible, studyVisible]);

  const featureRows: Row[] = useMemo(() => {
    const list = !query.trim()
      ? SUGGESTED_PATHS.map((p) => index.find((e) => e.path === p)).filter((e): e is NonNullable<typeof e> => !!e && isVisible(e.path))
      : searchFeatures(query, index, { limit: 8, isVisible });
    return list.map((e) => ({ key: e.path, name: e.name, description: e.description, section: e.section, path: e.path }));
  }, [query, index, isVisible]);

  const materialRows: Row[] = useMemo(
    () =>
      mode === "materi" && material?.state === "done" && material.q === query.trim()
        ? material.items.map((h) => ({ key: h.href, name: h.code ? `${h.code} · ${h.title}` : h.title, description: h.snippet, section: h.where, path: h.href }))
        : [],
    [mode, material, query],
  );

  const results = mode === "fitur" ? featureRows : materialRows;
  const trimmed = query.trim();
  const materialReady = mode === "materi" && trimmed.length >= MATERIAL_QUERY_MIN;
  const materialLoading = materialReady && (!material || material.q !== trimmed || material.state === "loading");

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActive(0);
    setMaterial(null);
    setMode("fitur");
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !isTypingTarget(e.target)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    const onOpen = (e: Event) => {
      const wanted = (e as CustomEvent<{ mode?: SearchMode }>).detail?.mode;
      setMode(wanted === "materi" ? "materi" : "fitur");
      setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_SEARCH_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open, mode]);

  // Mode materi: tunggu jeda ketik, lalu tanya server (hasil lama dibuang bila kata kunci berubah)
  useEffect(() => {
    if (!open || mode !== "materi" || trimmed.length < MATERIAL_QUERY_MIN) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setMaterial({ q: trimmed, items: [], state: "loading" });
      try {
        const res = await fetch(`/api/materi/search?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { items: MaterialHit[] };
        setMaterial({ q: trimmed, items: data.items ?? [], state: "done" });
      } catch (err) {
        if ((err as { name?: string }).name === "AbortError") return;
        setMaterial({ q: trimmed, items: [], state: "error" });
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, mode, trimmed]);

  const go = (path: string) => {
    close();
    router.push(path);
  };

  const switchMode = (next: SearchMode) => {
    setMode(next);
    setActive(0);
    inputRef.current?.focus();
  };

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      switchMode(mode === "fitur" ? "materi" : "fitur");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (results.length ? (a + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (results.length ? (a - 1 + results.length) % results.length : 0));
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      go(results[active].path);
    }
  };

  if (!open) return null;

  const placeholder = mode === "fitur" ? "Cari fitur, misalnya: kamus, skimming, terjemahan…" : "Cari di judul dan isi pelajaran, misalnya: preposisi, salam…";
  const tabClass = (m: SearchMode) =>
    `min-h-[36px] px-3 rounded-full text-sm font-semibold transition-colors ${mode === m ? "bg-brand-tint text-brand-ink" : "text-muted-foreground hover:text-foreground"}`;

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center p-4 pt-[10vh]" role="presentation">
      <div className="absolute inset-0 bg-black/50" onClick={close} aria-hidden="true" />
      <div role="dialog" aria-modal="true" aria-label={mode === "fitur" ? "Cari fitur" : "Cari di materi"} className="relative w-full max-w-xl bg-card text-foreground border border-border rounded-card shadow-2xl overflow-hidden">
        <div className="flex items-center gap-1 px-3 pt-2" role="group" aria-label="Mode pencarian">
          <button type="button" aria-pressed={mode === "fitur"} onClick={() => switchMode("fitur")} className={tabClass("fitur")}>Fitur</button>
          <button type="button" aria-pressed={mode === "materi"} onClick={() => switchMode("materi")} className={tabClass("materi")}>Cari di materi</button>
        </div>
        <div className="flex items-center gap-3 px-4 border-b border-border">
          <Search className="w-5 h-5 text-muted-foreground shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onInputKey}
            role="combobox"
            aria-expanded="true"
            aria-controls="feature-search-results"
            aria-activedescendant={results[active] ? `feature-search-${active}` : undefined}
            placeholder={placeholder}
            className="flex-1 min-h-[52px] bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
          {materialLoading && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground shrink-0" aria-label="Mencari" />}
          <button type="button" onClick={close} aria-label="Tutup pencarian" className="min-h-[44px] min-w-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <ul id="feature-search-results" role="listbox" aria-label="Hasil pencarian" className="max-h-[55vh] overflow-y-auto p-2">
          {mode === "fitur" && !trimmed && <li className="px-3 pt-1 pb-2 text-xs font-bold text-muted-foreground" role="presentation">Sering dibuka</li>}
          {results.map((r, i) => (
            <li key={r.key} role="presentation">
              <button
                type="button"
                id={`feature-search-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(r.path)}
                className={`w-full text-left min-h-[48px] px-3 py-2 rounded-control flex items-center gap-3 ${i === active ? "bg-brand-tint text-foreground" : "hover:bg-muted"}`}
              >
                <span className="flex-1 min-w-0">
                  <span className="block font-bold text-sm truncate">{r.name}</span>
                  {r.description && <span className="block text-xs text-muted-foreground line-clamp-2">{r.description}</span>}
                </span>
                <span className="text-[11px] text-muted-foreground shrink-0 hidden sm:block">{r.section}</span>
                {i === active && <CornerDownLeft className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />}
              </button>
            </li>
          ))}

          {mode === "fitur" && trimmed && results.length === 0 && (
            <li role="presentation" className="px-3 py-6 text-sm text-muted-foreground text-center">
              Tidak ada fitur yang cocok dengan &ldquo;{query}&rdquo;.{" "}
              <button type="button" onClick={() => go("/help")} className="underline text-brand-ink font-semibold min-h-[44px]">
                Tanya Liter AI di Pusat Bantuan
              </button>
            </li>
          )}

          {mode === "materi" && !materialReady && (
            <li role="presentation" className="px-3 py-6 text-sm text-muted-foreground text-center">
              Ketik minimal {MATERIAL_QUERY_MIN} huruf untuk mencari di judul dan isi unit Kursus Dasar dan pelajaran Modul Belajar.
            </li>
          )}
          {materialReady && !materialLoading && material?.state === "error" && (
            <li role="presentation" className="px-3 py-6 text-sm text-center text-danger">Pencarian materi sedang bermasalah. Coba lagi sebentar.</li>
          )}
          {materialReady && !materialLoading && material?.state === "done" && results.length === 0 && (
            <li role="presentation" className="px-3 py-6 text-sm text-muted-foreground text-center">
              Tidak ada materi yang cocok dengan &ldquo;{query}&rdquo;.{" "}
              <button type="button" onClick={() => switchMode("fitur")} className="underline text-brand-ink font-semibold min-h-[44px]">
                Cari di fitur
              </button>
            </li>
          )}
        </ul>

        <p className="px-4 py-2 border-t border-border text-[11px] text-muted-foreground hidden sm:block">
          ↑ ↓ pilih · Enter buka · Tab ganti mode · Esc tutup · Ctrl+K atau / kapan saja
        </p>
      </div>
    </div>
  );
}
