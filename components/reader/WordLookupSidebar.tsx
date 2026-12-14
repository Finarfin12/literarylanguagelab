"use client";
import { IconButton } from "@/components/ui/Tip";


import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { X, BookOpen, BookmarkPlus, Loader2, Globe, Wind, Languages, Music, Quote, GitMerge, Network, Volume2, RotateCcw, Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Swal from "sweetalert2";
import dynamic from "next/dynamic";
import { findQuotes, type BookQuote, type QuoteChapter, type QuotePage, type QuoteUnit } from "@/lib/book-quotes";
import { initialLens, LENS_GROUPS, LENSES, lensRelevance } from "@/lib/lenses";
import {
  initialLensState, lensReducer, savableDefinition, viewFromLexicon, viewFromLookup, viewLabel,
  type BuildResult, type LensView,
} from "@/lib/lens-state";
import { lookupErrorMessage } from "@/lib/lens-safe";
import MorphosyntaxPanel from "@/components/morphosyntax/MorphosyntaxPanel";
import type { SelectedWord } from "@/lib/morphosyntax/contracts";

const SemanticMapViewer = dynamic(() => import("./SemanticMapViewer"), { ssr: false, loading: () => <div className="h-[350px] flex items-center justify-center bg-foreground/5 rounded-2xl animate-pulse"><Loader2 className="w-6 h-6 animate-spin text-brand" /></div> });

interface WordLookupSidebarProps {
  word: string | null;
  contextSentence: string | null;
  textId: string;
  positionOffset?: number | null;
  analysisContext?: { source: string; selected: SelectedWord } | null;
  title: string;
  author: string;
  dictionaryPrefs?: import("@/lib/user-preferences").ReaderPreferences["dictionary"];
  learningPrefs?: import("@/lib/user-preferences").ReaderPreferences["learning"];
  /** Isi buku yang sedang dibuka, untuk lensa "Kutipan di buku ini". */
  units?: QuoteUnit[];
  pages?: QuotePage[];
  chapters?: QuoteChapter[];
  onJumpToQuote?: (quote: BookQuote) => void;
  onClose: () => void;
}

const ICONS: Record<string, typeof BookOpen> = {
  "literary-focus": BookOpen,
  translate: Languages,
  nuance: Wind,
  phonetics: Volume2,
  rhyme: Music,
  etymology: GitMerge,
  cultural: Globe,
  "book-quotes": Quote,
  grammar: BookOpen,
  collocations: BookmarkPlus,
  "semantic-map": Network,
};

// Warna node peta makna (urutan = group di lib/lens-safe.ts) beserta legenda.
const MAP_LEGEND = [
  { label: "Kata ini", color: "#10b981" },
  { label: "Sinonim", color: "#8b5cf6" },
  { label: "Lawan kata", color: "#3b82f6" },
  { label: "Asosiasi", color: "#f59e0b" },
  { label: "Makna serupa", color: "#ef4444" },
];

export default function WordLookupSidebar(props:WordLookupSidebarProps) {return <WordLookupView key={JSON.stringify([props.textId,props.word,props.contextSentence,props.analysisContext])} {...props}/>;}
function WordLookupView({ word, contextSentence, textId, positionOffset, analysisContext, title, author, dictionaryPrefs, learningPrefs, units = [], pages = [], chapters = [], onJumpToQuote, onClose }: WordLookupSidebarProps) {
  const [state, dispatch] = useReducer(lensReducer, initialLensState);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [emoji, setEmoji] = useState<string | null>(null);

  const stateRef = useRef(state);
  useEffect(()=>{stateRef.current=state;},[state]);
  const propsRef = useRef({ word, contextSentence, title, author, dictionaryPrefs });
  useEffect(()=>{propsRef.current={word,contextSentence,title,author,dictionaryPrefs};},[word,contextSentence,title,author,dictionaryPrefs]);
  // Epoch naik tiap kata ATAU kalimat konteks berganti; respons dari epoch lama dibuang (bug respons lama menimpa kata baru).
  const epochRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const autoSavedEpoch = useRef(-1);

  const postLookup = useCallback(async (lens: string, signal: AbortSignal, extra?: Record<string, unknown>): Promise<BuildResult> => {
    const p = propsRef.current;
    try {
      const res = await fetch("/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal,
        body: JSON.stringify({ word: p.word, contextSentence: p.contextSentence, title: p.title, author: p.author, mode: lens, dictionaryPrefs: p.dictionaryPrefs, ...extra }),
      });
      const json = await res.json().catch(() => null);
      return viewFromLookup(lens, res.status, json);
    } catch (e) {
      if ((e as Error)?.name === "AbortError") throw e;
      return { ok: false, message: lookupErrorMessage("other") };
    }
  }, []);

  const fetchView = useCallback(async (lens: string, signal: AbortSignal): Promise<BuildResult> => {
    const p = propsRef.current;
    const lexiconKind = lens === "rhyme" ? "rhyme" : lens === "collocations" ? "collocations" : lens === "semantic-map" ? "semantic" : null;
    if (lexiconKind && p.word) {
      try {
        const res = await fetch(`/api/lexicon?kind=${lexiconKind}&word=${encodeURIComponent(p.word)}`, { signal });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.unsupported === "phrase") return { ok: false, message: "Lensa ini dirancang untuk satu kata. Pilih satu kata untuk melihat hasilnya." };
        const view = viewFromLexicon(lens, p.word, res.status, json);
        if (view) return { ok: true, view };
      } catch (e) {
        if ((e as Error)?.name === "AbortError") throw e;
      }
      // Data kamus tidak tersedia → AI berlabel "perkiraan AI".
    }
    return postLookup(lens, signal);
  }, [postLookup]);

  const postVocabulary = useCallback(async (payload: Record<string, unknown>) => {
    setSaving(true);
    try {
      const res = await fetch("/api/vocabulary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          word, contextSentence, contextSource: `${title} by ${author}`,
          masteryLevel: learningPrefs?.default_mastery || 0, text_id: textId, position_offset: positionOffset, ...payload,
        }),
      });
      if (res.ok) setSaved(true);
      else throw new Error("save failed");
    } catch (error) {
      console.error(error);
      Swal.fire("Gagal", "Gagal menyimpan kata. Coba lagi.", "error");
    } finally {
      setSaving(false);
    }
  }, [word, contextSentence, title, author, learningPrefs, textId, positionOffset]);

  const runLens = useCallback(async (lens: string, force = false) => {
    dispatch({ type: "select", lens });
    if (lens === "book-quotes") return;
    const epoch = epochRef.current;
    const existing = stateRef.current.entries[lens];
    if (existing && existing.status !== "error" && !force) return;
    dispatch({ type: "start", lens, epoch });
    const controller = abortRef.current ?? new AbortController();
    abortRef.current = controller;
    try {
      const built = await fetchView(lens, controller.signal);
      if (epoch !== epochRef.current) return;
      if (built.ok) {
        const action={type:"done" as const,lens,epoch,view:built.view};
        dispatch(action);
        if(lens==="literary-focus" && learningPrefs?.auto_add_vocab && autoSavedEpoch.current!==epoch){
          const definition=savableDefinition(lensReducer(stateRef.current,action));
          if(definition){autoSavedEpoch.current=epoch;void postVocabulary({definition});}
        }
      }
      else dispatch({ type: "fail", lens, epoch, message: built.message });
    } catch {
      // dibatalkan karena kata/konteks berganti
    }
  }, [fetchView,learningPrefs,postVocabulary]);

  useEffect(() => {
    if (!word) return;
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    epochRef.current += 1;
    const epoch = epochRef.current;
    const lens = initialLens(word);
    dispatch({ type: "open", epoch, word, context: contextSentence ?? "", lens });

    void runLens(lens, true);
    void (async () => {
      try {
        const res = await fetch("/api/lookup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: abortRef.current?.signal,
          body: JSON.stringify({ word, mode: "pictionary", contextSentence, title, author }),
        });
        const data = await res.json().catch(() => null);
        if (epoch === epochRef.current && res.ok && typeof data?.result === "string") setEmoji(data.result);
      } catch {
        // abaikan
      }
    })();
    return () => abortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word, contextSentence]);

  const handleSave = async () => {
    if (!word) return;
    const active = stateRef.current.entries[stateRef.current.active];
    if (active?.status === "ok" && active.view.kind === "collocations" && active.view.phrases.length) {
      await postVocabulary({ collocations: active.view.phrases });
      return;
    }
    // Definisi ringkas dari Fokus sastra yang BERHASIL. Pesan galat tidak pernah disimpan.
    let definition = savableDefinition(stateRef.current);
    if (!definition) {
      const epoch = epochRef.current;
      setSaving(true);
      try {
        const built = await fetchView("literary-focus", abortRef.current?.signal ?? new AbortController().signal);
        if (epoch !== epochRef.current) return;
        if (!built.ok) {
          Swal.fire("Belum bisa disimpan", built.message, "info");
          return;
        }
        dispatch({ type: "done", lens: "literary-focus", epoch, view: built.view });
        definition = built.view.kind === "markdown" ? savableDefinition({ ...stateRef.current, entries: { "literary-focus": { status: "ok", view: built.view } } }) : null;
      } catch {
        return;
      } finally {
        setSaving(false);
      }
    }
    if (definition) await postVocabulary({ definition });
  };

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const speakWord = async () => {
    if (!word || typeof window === "undefined") return;

    let ttsProvider = "browser";
    try {
      const savedPrefs = localStorage.getItem("user_preferences");
      if (savedPrefs) {
        const p = JSON.parse(savedPrefs);
        if (p.reading?.tts_provider) ttsProvider = p.reading.tts_provider;
      }
    } catch {}

    window.speechSynthesis.cancel();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    const speakBrowser = () => {
      if (!window.speechSynthesis) return;
      const utterance = new SpeechSynthesisUtterance(word);
      utterance.lang = "en-US";
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    };

    if (ttsProvider === "groq") {
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: word }),
        });
        if (!res.ok) throw new Error("TTS failed");
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => URL.revokeObjectURL(url);
        audio.onerror = () => URL.revokeObjectURL(url);
        await audio.play();
      } catch (err) {
        console.error("Groq TTS Error:", err);
        speakBrowser();
      }
    } else {
      speakBrowser();
    }
  };

  if (!word) return null;

  const active = state.active;
  const entry = state.entries[active];
  const activeLens = LENSES.find((l) => l.id === active);
  const activeRelevance = lensRelevance(active, word);
  const activeLoading = entry?.status === "loading";

  return (
    <div className="flex flex-col h-full bg-background relative overflow-hidden">
      <div className="p-4 border-b border-border flex items-center justify-between z-10 relative">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <h2 data-testid="lookup-word" title={word} className="text-xl font-serif font-medium text-foreground truncate min-w-0 flex items-center gap-2">
            {word}
            {emoji && <span className="text-2xl ml-1">{emoji}</span>}
          </h2>
          <IconButton
            onClick={speakWord}
            className="w-11 h-11 flex items-center justify-center bg-brand-tint text-brand-ink rounded-full hover:bg-brand-tint/70 transition-colors"
            tip="Dengarkan pengucapan"
            aria-label="Dengarkan pengucapan"
          >
            <Volume2 className="w-4 h-4" />
          </IconButton>
        </div>
        <IconButton tip="Tutup" onClick={onClose} className="w-11 h-11 flex items-center justify-center hover:bg-muted rounded-full text-muted-foreground transition-colors" aria-label="Tutup">
          <X className="w-5 h-5" />
        </IconButton>
      </div>

      {/* 4 kelompok, 11 lensa */}
      <div data-testid="lookup-modes" className="p-3 space-y-2 border-b border-border z-10 relative overflow-y-auto overscroll-contain max-h-[34dvh] lg:max-h-[40vh] shrink-0">
        {LENS_GROUPS.map((group) => (
          <div key={group.id} role="group" aria-label={group.label} data-testid={`lens-group-${group.id}`}>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">{group.label}</p>
            <div className="grid grid-cols-3 gap-2">
              {LENSES.filter((l) => l.group === group.id).map((lens) => {
                const Icon = ICONS[lens.id] ?? BookOpen;
                const isActive = active === lens.id;
                const rel = lensRelevance(lens.id, word);
                return (
                  <button
                    key={lens.id}
                    data-testid={`lens-${lens.id}`}
                    aria-pressed={isActive}
                    aria-describedby={rel.note ? `lens-note-${lens.id}` : undefined}
                    onClick={() => void runLens(lens.id)}
                    className={`flex flex-col items-center justify-center gap-0.5 min-h-[56px] p-1.5 rounded-control text-[11px] font-medium transition-colors text-center ${
                      isActive
                        ? "bg-brand-tint text-brand-ink border border-brand-solid"
                        : "bg-muted text-muted-foreground hover:text-foreground border border-transparent"
                    } ${rel.dim && !isActive ? "opacity-55" : ""}`}
                  >
                    <Icon className="w-4 h-4 mb-1" />
                    <span className="leading-tight">{lens.label}</span>
                    {rel.note && <><span className="text-[10px] leading-tight font-normal">Kurang cocok</span><span id={`lens-note-${lens.id}`} className="sr-only">{rel.note}</span></>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div data-testid="lookup-body" className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 z-10 relative">
        <div className="bg-card border border-border rounded-card p-4 mb-6">
          <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wider font-bold">Konteks Kalimat</p>
          <p data-testid="lookup-context" className="text-sm italic text-foreground/80 leading-relaxed">&quot;{contextSentence}&quot;</p>
          {analysisContext ? <MorphosyntaxPanel source={analysisContext.source} selected={analysisContext.selected} label={`Bentuk dan fungsi: ${word}`} /> : <p className="text-xs text-muted-foreground">Pilih satu kemunculan kata di bacaan untuk melihat fungsi tepatnya.</p>}
        </div>

        {activeRelevance.dim && (
          <p data-testid="lens-relevance-note" className="text-xs text-muted-foreground mb-4 border-l-2 border-border pl-3">{activeRelevance.note}</p>
        )}

        {active === "book-quotes" ? (
          <BookQuotesPanel
            key={`${word}|${contextSentence}`}
            word={word}
            contextSentence={contextSentence}
            blockIndex={positionOffset ?? null}
            units={units}
            pages={pages}
            chapters={chapters}
            onJump={onJumpToQuote}
          />
        ) : activeLoading || !entry ? (
          <div className="flex flex-col items-center justify-center py-12 text-brand-ink">
            <Loader2 className="w-10 h-10 animate-spin mb-4" />
            <p className="text-sm font-medium animate-pulse">Menjalankan {activeLens?.label}...</p>
          </div>
        ) : entry.status === "error" ? (
          <div role="alert" data-testid="lens-error" className="rounded-card border border-border bg-card p-4 text-center">
            <p className="text-sm text-foreground mb-3">{entry.message}</p>
            {entry.retryable && (
              <button onClick={() => void runLens(active, true)} className="min-h-[44px] px-4 rounded-control bg-brand-solid text-on-brand text-sm font-semibold inline-flex items-center gap-2">
                <RotateCcw className="w-4 h-4" /> Coba lagi
              </button>
            )}
          </div>
        ) : (
          <LensResult view={entry.view} word={word} />
        )}
      </div>

      <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-border bg-background z-10 relative shrink-0">
        <button
          onClick={() => void handleSave()}
          disabled={saving || saved || activeLoading}
          className={`w-full min-h-[48px] py-3 rounded-control flex items-center justify-center gap-2 font-semibold text-sm transition-colors ${
            saved
              ? "bg-brand-tint text-brand-ink border border-brand/30"
              : "bg-brand-solid text-on-brand"
          } disabled:opacity-50`}
        >
          {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <BookmarkPlus className="w-5 h-5" />}
          {saved ? "Tersimpan di Kamus!" : "Simpan Kata"}
        </button>
      </div>
    </div>
  );
}

function SourceLabel({ view }: { view: LensView }) {
  return <p data-testid="lens-source" className="mt-4 text-[11px] text-muted-foreground italic">{viewLabel(view.source, view.kind)}</p>;
}

function LensResult({ view, word }: { view: LensView; word: string }) {
  if (view.kind === "map") {
    return (
      <div className="mt-4">
        <SemanticMapViewer data={view.data} />
        <ul className="flex flex-wrap gap-3 mt-3 text-xs text-muted-foreground" aria-label="Legenda warna" data-testid="map-legend">
          {MAP_LEGEND.map((l) => (
            <li key={l.label} className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded-full" style={{ background: l.color }} aria-hidden="true" />{l.label}</li>
          ))}
        </ul>
        <p className="text-xs text-center text-muted-foreground mt-3 italic">Bisa di-drag, zoom, dan digeser.</p>
        <SourceLabel view={view} />
      </div>
    );
  }
  if (view.kind === "collocations") {
    return (
      <div className="space-y-3 mt-4">
        <p className="text-sm font-medium text-foreground mb-2">Kolokasi untuk <strong>{word}</strong>:</p>
        {view.phrases.map((col, idx) => (
          <div key={idx} className="p-3 bg-brand-tint border border-brand/30 rounded-control text-brand-ink font-serif text-lg text-center">{col}</div>
        ))}
        <SourceLabel view={view} />
      </div>
    );
  }
  if (view.kind === "rhyme") {
    const groups = (title: string, list: { syllables: number; words: string[] }[]) =>
      list.length > 0 && (
        <div className="mb-4">
          <h3 className="text-sm font-bold text-foreground mb-2">{title}</h3>
          {list.map((g) => (
            <p key={g.syllables} className="text-sm text-foreground/90 mb-1.5">
              <span className="text-xs text-muted-foreground mr-2">{g.syllables ? `${g.syllables} suku kata` : "Lainnya"}</span>
              {g.words.join(", ")}
            </p>
          ))}
        </div>
      );
    return (
      <div className="mt-2">
        {groups("Rima sempurna", view.data.perfect)}
        {groups("Rima mendekati", view.data.near)}
        <SourceLabel view={view} />
      </div>
    );
  }
  if (view.kind === "phonetics") {
    return (
      <div>
        {view.ipa && (
          <p data-testid="lens-ipa" className="text-2xl font-serif text-foreground mb-4">/{view.ipa}/</p>
        )}
        <div className="prose prose-sm dark:prose-invert prose-brand max-w-none prose-p:leading-relaxed prose-headings:text-brand-ink prose-headings:font-serif">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{view.text}</ReactMarkdown>
        </div>
        <SourceLabel view={view} />
      </div>
    );
  }
  return (
    <div>
      <div className="prose prose-sm dark:prose-invert prose-brand max-w-none prose-p:leading-relaxed prose-headings:text-brand-ink prose-headings:font-serif">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{view.text}</ReactMarkdown>
      </div>
      <SourceLabel view={view} />
    </div>
  );
}

function highlight(text: string, start: number, end: number) {
  return (
    <>
      {text.slice(0, start)}
      <mark className="bg-brand-tint text-brand-ink rounded px-0.5">{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  );
}

function BookQuotesPanel({ word, contextSentence, blockIndex, units, pages, chapters, onJump }: {
  word: string; contextSentence: string | null; blockIndex: number | null; units: QuoteUnit[]; pages: QuotePage[]; chapters: QuoteChapter[];
  onJump?: (quote: BookQuote) => void;
}) {
  const first = useMemo(
    () => findQuotes(units, pages, chapters, word, { exclude: contextSentence, excludeBlockIndex: blockIndex, limit: 5 }),
    [units, pages, chapters, word, contextSentence, blockIndex],
  );
  const [more, setMore] = useState<BookQuote[]>([]);
  const [compare, setCompare] = useState<{ status: "idle" | "loading" | "ok" | "error"; text?: string; message?: string }>({ status: "idle" });
  const shown = [...first.items, ...more];

  const loadMore = () => {
    const skip = new Set(shown.map((q) => q.key));
    const next = findQuotes(units, pages, chapters, word, { exclude: contextSentence, excludeBlockIndex: blockIndex, limit: 5, skip });
    setMore((m) => [...m, ...next.items]);
  };

  const runCompare = async () => {
    setCompare({ status: "loading" });
    try {
      const res = await fetch("/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word, mode: "compare-usage", quotes: shown.map((q) => q.text) }),
      });
      const json = await res.json().catch(() => null);
      const built = viewFromLookup("compare-usage", res.status, json);
      if (built.ok && built.view.kind === "markdown") setCompare({ status: "ok", text: built.view.text });
      else setCompare({ status: "error", message: built.ok ? lookupErrorMessage("invalid") : built.message });
    } catch {
      setCompare({ status: "error", message: lookupErrorMessage("other") });
    }
  };

  if (first.total === 0) {
    return <p data-testid="quotes-empty" className="text-sm text-muted-foreground">Kata ini hanya muncul di kalimat ini.</p>;
  }

  return (
    <div data-testid="book-quotes">
      <p data-testid="quotes-count" className="text-sm font-medium text-foreground mb-3">Muncul {first.total} kali di buku ini <span className="text-muted-foreground font-normal">(di kalimat lain)</span></p>
      <ul className="space-y-2">
        {shown.map((q) => (
          <li key={q.key}>
            <button
              type="button"
              data-testid="quote-item"
              onClick={() => onJump?.(q)}
              className="w-full text-left min-h-[44px] p-3 rounded-control border border-border bg-card hover:bg-muted transition-colors"
            >
              <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                {q.chapter ? `${q.chapter} · ` : ""}Hal {q.page}
              </span>
              <span className="block text-sm font-serif leading-relaxed text-foreground">{highlight(q.text, q.matchStart, q.matchEnd)}</span>
            </button>
          </li>
        ))}
      </ul>
      {shown.length < first.total && (
        <button type="button" onClick={loadMore} className="mt-3 w-full min-h-[44px] rounded-control border border-border text-sm font-semibold text-foreground hover:bg-muted">
          Muat lagi
        </button>
      )}
      {shown.length >= 2 && (
        <div className="mt-4">
          <button type="button" onClick={() => void runCompare()} disabled={compare.status === "loading"} className="w-full min-h-[44px] rounded-control bg-brand-tint text-brand-ink text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60">
            {compare.status === "loading" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} Bandingkan pemakaiannya
          </button>
          {compare.status === "ok" && (
            <div className="mt-3">
              <div className="prose prose-sm dark:prose-invert prose-brand max-w-none"><ReactMarkdown remarkPlugins={[remarkGfm]}>{compare.text ?? ""}</ReactMarkdown></div>
              <p className="mt-2 text-[11px] text-muted-foreground italic">Berbantuan AI, hanya dari kutipan di atas.</p>
            </div>
          )}
          {compare.status === "error" && <p role="alert" className="mt-2 text-sm text-foreground">{compare.message}</p>}
        </div>
      )}
      <p data-testid="quotes-source" className="mt-4 text-[11px] text-muted-foreground italic">Sumber: dari buku ini</p>
    </div>
  );
}
