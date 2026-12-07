"use client";
import { IconButton } from "@/components/ui/Tip";


import { useState, useEffect, use, useRef, useCallback } from "react";
import { ArrowLeft, BookmarkPlus, Highlighter, Check, ScanSearch, BrainCircuit } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useGutenbergBook } from "@/components/reader/useGutenbergBook";
import BookLoadStatus from "@/components/reader/BookLoadStatus";
import BookmarkSidebar from "@/components/reader/BookmarkSidebar";
import type { ReaderLevel } from "@/lib/simplify-rules";
import TextDisplay from "@/components/reader/TextDisplay";
import ResponsivePanel from "@/components/ui/ResponsivePanel";
import SentenceAnalysisSidebar from "@/components/reader/SentenceAnalysisSidebar";
import TopActions from "@/components/TopActions";
import VocabFlashcardModal from "@/components/reader/VocabFlashcardModal";
import { IA_NOTICE_OCR } from "@/lib/internet-archive";

/** Id dari URL bisa berbentuk "ia%3Anama"; samakan agar kunci penyimpanan dan penanda bacaan konsisten. */
function decodeReaderId(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

type LocalBookmark = {
  id: string;
  position: number;
  quoteText?: string;
  note?: string;
  color?: string;
  type: "highlight" | "bookmark";
  label?: string;
};

export default function GutenbergReaderPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const gutenbergId = decodeReaderId(resolvedParams.id);
  return <GutenbergReader key={gutenbergId} gutenbergId={gutenbergId} />;
}

function GutenbergReader({ gutenbergId }: { gutenbergId: string }) {
  const searchParams = useSearchParams();
  const { bookMeta, bookBlocks, loading, error, cached, ocr, retry } = useGutenbergBook(gutenbergId, searchParams.get("title"), searchParams.get("author"));
  const containerRef = useRef<HTMLDivElement>(null);

  const [bookmarkOpen, setBookmarkOpen] = useState(false);
  const [bookmarks, setBookmarks] = useState<LocalBookmark[]>([]);
  const [bookmarksLoaded, setBookmarksLoaded] = useState(false);
  const [selection, setSelection] = useState<{ text: string; position: number } | null>(null);
  const [selectionCoords, setSelectionCoords] = useState<{ x: number; y: number } | null>(null);
  const [readerLevel, setReaderLevel] = useState<ReaderLevel>("A2");
  const [analysisOpen, setAnalysisOpen] = useState(false);
  const closeAnalysis = useCallback(() => setAnalysisOpen(false), []);
  const closeBookmarks = useCallback(() => setBookmarkOpen(false), []);
  const [analysisSentence, setAnalysisSentence] = useState<string | null>(null);
  const [vocabContextText, setVocabContextText] = useState<string | null>(null);
  const [jumpTo, setJumpTo] = useState<{ block: number; nonce: number } | null>(null);
  const currentBlockRef = useRef(0);
  const handlePositionChange = useCallback((blockIndex: number) => {
    currentBlockRef.current = blockIndex;
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(`gutenberg-progress-${gutenbergId}`);
    if (saved) {
      const { bookmarks: savedBookmarks } = JSON.parse(saved);
      if (savedBookmarks) setBookmarks(savedBookmarks);
    }
    setBookmarksLoaded(true);
  }, [gutenbergId]);

  useEffect(() => { if (bookmarksLoaded) localStorage.setItem(`gutenberg-progress-${gutenbergId}`, JSON.stringify({ bookmarks })); }, [bookmarks, gutenbergId, bookmarksLoaded]);


  const handleTextSelect = () => {
    const sel = window.getSelection();
    if (!sel || !sel.toString().trim() || !containerRef.current) {
      setSelection(null);
      setSelectionCoords(null);
      return;
    }
    const text = sel.toString().trim();
    if (text.length < 2) { setSelection(null); setSelectionCoords(null); return; }
    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const containerRect = containerRef.current.getBoundingClientRect();
    const blockEl = sel.anchorNode?.parentElement?.closest("[data-block-idx]");
    const position = blockEl ? Number(blockEl.getAttribute("data-block-idx")) : currentBlockRef.current;
    setSelection({ text, position });
    setSelectionCoords({ x: rect.left + rect.width / 2 - containerRect.left, y: rect.top - containerRect.top - 10 });
  };

  // Listener seleksi dipasang sekali; ref memastikan versi handler terbaru yang dipanggil
  const handleTextSelectRef = useRef(handleTextSelect);
  useEffect(() => {
    handleTextSelectRef.current = handleTextSelect;
  });
  const onTextSelect = useCallback(() => handleTextSelectRef.current(), []);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    const handleSelectionChange = () => {
      clearTimeout(timer);
      timer = setTimeout(onTextSelect, 500); // 500ms debounce
    };
    document.addEventListener("selectionchange", handleSelectionChange);
    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
      clearTimeout(timer);
    };
  }, [onTextSelect]);

  const addHighlight = () => {
    if (!selection) return;
    const id = crypto.randomUUID();
    setBookmarks((prev) => [...prev, { id, position: selection.position, quoteText: selection.text, type: "highlight", color: "#FFEB3B" }]);
    setSelection(null);
    setSelectionCoords(null);
    window.getSelection()?.removeAllRanges();
  };

  const addBookmark = () => {
    if (!selection) return;
    const id = crypto.randomUUID();
    setBookmarks((prev) => [...prev, { id, position: selection.position, quoteText: selection.text, type: "bookmark", label: selection.text.slice(0, 40) }]);
    setSelection(null);
    setSelectionCoords(null);
    window.getSelection()?.removeAllRanges();
  };

  const openAnalysis = () => {
    if (!selection) return;
    setAnalysisSentence(selection.text);
    setAnalysisOpen(true);
    setSelection(null);
    setSelectionCoords(null);
    window.getSelection()?.removeAllRanges();
  };

  const goToPosition = (position: number) => {
    setJumpTo({ block: position, nonce: Date.now() });
    setBookmarkOpen(false);
  };

  const deleteBookmark = (id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  const handleGenerateVocab = () => {
    if (bookBlocks.length === 0) return;

    // Ambil ~50 blok di sekitar posisi baca saat ini
    const approxIndex = currentBlockRef.current;
    const startIndex = Math.max(0, approxIndex - 5);
    const endIndex = Math.min(bookBlocks.length, startIndex + 50);
    
    // Join text and truncate to avoid overwhelming API limits
    const textSample = bookBlocks.slice(startIndex, endIndex).map(b => b.text).join('\n').substring(0, 10000);
    setVocabContextText(textSample);
  };

  if (loading || error) return <BookLoadStatus loading={loading} error={error} onRetry={retry} />;

  return (
    <div className="max-w-4xl mx-auto bg-card min-h-screen lg:border-x border-border relative">
      <div className="sticky top-0 bg-card border-b border-border px-3 py-2 md:p-4 pr-24 sm:pr-32 flex items-center justify-between z-10">
        <Link href="/baca" aria-label="Kembali ke pencarian" className="p-2.5 bg-muted hover:bg-brand-solid hover:text-on-brand rounded-full transition-colors shrink-0">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1 text-center truncate px-4">
          <h1 className="font-serif font-bold text-base md:text-lg truncate">{bookMeta.title}</h1>
          <p className="text-xs text-muted-foreground truncate">{bookMeta.author}</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <TopActions className="hidden sm:flex items-center gap-1 mr-2" />
          {cached && <Check className="w-4 h-4 text-brand-ink" />}
          <IconButton showLabel onClick={handleGenerateVocab} className="min-w-11 min-h-11 p-1.5 flex flex-col sm:flex-row items-center justify-center bg-brand-tint text-brand-ink rounded-control hover:bg-brand-tint/70 transition-colors" tip="Kosakata bab">
            <BrainCircuit className="w-4 h-4" />
          </IconButton>
          <IconButton showLabel tip="Simpan" onClick={() => setBookmarkOpen(!bookmarkOpen)} className="min-w-11 min-h-11 p-1.5 flex flex-col items-center justify-center bg-muted rounded-xl hover:bg-muted transition-colors text-muted-foreground hover:text-brand-ink">
            <BookmarkPlus className="w-4 h-4" />
          </IconButton>
        </div>
      </div>

      <div className="flex-1 relative overflow-hidden flex flex-col h-[calc(100dvh-57px-4rem)] md:h-[calc(100dvh-73px-4rem)] lg:h-[calc(100dvh-73px)]" ref={containerRef}>
        {ocr && (
          <p role="note" className="shrink-0 px-4 py-2 text-sm bg-warning-tint text-warning-ink border-b border-warning-ink/30">
            {IA_NOTICE_OCR}
          </p>
        )}
        <TextDisplay 
          textId={`gutenberg_${gutenbergId}`}
          title={bookMeta.title}
          author={bookMeta.author}
          blocks={bookBlocks}
          onTextSelect={onTextSelect}
          onReaderLevelChange={setReaderLevel}
          onPositionChange={handlePositionChange}
          jumpTo={jumpTo}
        />
        
        {selectionCoords && selection && (
          <div 
            className="absolute z-50 flex items-center gap-1 bg-card border border-border shadow-[0_4px_16px_rgba(31,36,32,0.18)] rounded-control p-1 animate-in zoom-in-95 duration-200"
            style={{ 
              left: Math.max(10, selectionCoords.x - 60), 
              top: Math.max(10, selectionCoords.y - 50) 
            }}
          >
            <IconButton onClick={addHighlight} className="p-2 hover:bg-muted text-warning-ink rounded-lg flex items-center gap-2 text-sm font-medium transition-colors" tip="Sorot">
              <Highlighter className="w-4 h-4" /> <span className="hidden sm:inline">Sorot</span>
            </IconButton>
            <div className="w-px h-6 bg-border mx-1"></div>
            <IconButton onClick={addBookmark} className="p-2 hover:bg-muted text-brand-ink rounded-lg flex items-center gap-2 text-sm font-medium transition-colors" tip="Simpan">
              <BookmarkPlus className="w-4 h-4" /> <span className="hidden sm:inline">Tandai</span>
            </IconButton>
            <div className="w-px h-6 bg-border mx-1"></div>
            <IconButton onClick={openAnalysis} className="p-2 hover:bg-muted text-brand-ink rounded-lg flex items-center gap-2 text-sm font-medium transition-colors" tip="Analisis">
              <ScanSearch className="w-4 h-4" /> <span className="hidden sm:inline">Analisis</span>
            </IconButton>
          </div>
        )}
      </div>

      {/* Sidebar Overlay: panel samping di ≥ lg, bottom sheet di HP */}
      <ResponsivePanel open={analysisOpen} onClose={closeAnalysis} label="Analisis Kalimat" width="450px" desktop="absolute">
        <SentenceAnalysisSidebar
          sentence={analysisSentence}
          level={readerLevel}
          title={bookMeta.title}
          author={bookMeta.author}
          onClose={closeAnalysis}
        />
      </ResponsivePanel>

      <BookmarkSidebar
        open={bookmarkOpen}
        onClose={closeBookmarks}
        bookmarks={bookmarks}
        onGoTo={goToPosition}
        onDelete={deleteBookmark}
      />

      {vocabContextText && (
        <VocabFlashcardModal 
          textContext={vocabContextText} 
          textId={`gutenberg-${gutenbergId}`} 
          onClose={() => setVocabContextText(null)} 
        />
      )}
    </div>
  );
}
