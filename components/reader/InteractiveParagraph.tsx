"use client";

import { useState, useEffect, useRef, memo } from "react";
import CulturalTextRenderer, { CulturalReference, type IdiomMark } from "./CulturalTextRenderer";
import { Loader2 } from "lucide-react";
import { coverageLabel } from "@/lib/simplify-rules";
import type { SimplifyResult } from "@/lib/simplify-engine";

import SyntaxAnalysis from "./SyntaxAnalysis";

interface InteractiveParagraphProps {
  text: string;
  culturalRefs: CulturalReference[];
  /** Penanda idiom untuk blok ini (dari reader); opsional. */
  idioms?: IdiomMark[];
  isBeginnerMode: boolean;
  beginnerLevel: string;
  beginnerLayout: "inline" | "below" | "split";
  showSyntax: boolean;
  isInspectMode?: boolean;
  onSentenceInspect?: (sentence: string) => void;
}

function InteractiveParagraph({
  text,
  culturalRefs,
  idioms,
  isBeginnerMode,
  beginnerLevel,
  beginnerLayout,
  showSyntax,
  isInspectMode = false,
  onSentenceInspect
}: InteractiveParagraphProps) {
  const [simplified, setSimplified] = useState<(SimplifyResult & { source: string }) | null>(null);
  const current = simplified?.source === text && simplified.level === beginnerLevel ? simplified : null;
  const simplifiedText = current?.simplifiedText ?? null;
  const badge = current ? <span className="block mt-2 text-xs font-sans text-muted-foreground" title="Cakupan Kosakata Inti NGSL; panduan editorial, bukan sertifikasi CEFR.">{coverageLabel(current.level, current.coveragePct, current.meetsTarget)}</span> : null;
  
  const [loadingSimplified, setLoadingSimplified] = useState(false);
  
  const [errorSimplified, setErrorSimplified] = useState<string | null>(null);
  
  
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  // Intersection Observer untuk lazy-load teks sederhana. Hanya dibuat saat Teks sesuai level
  // aktif agar halaman panjang tidak membawa ratusan observer yang tidak dipakai.
  useEffect(() => {
    if (!isBeginnerMode || isVisible) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        setIsVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: "200px" });

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    return () => observer.disconnect();
  }, [isBeginnerMode, isVisible]);

  // Batalkan respons lama saat teks/level berubah agar hasil tidak salah label.
  useEffect(() => {
    if (!isBeginnerMode || !isVisible || text.split(" ").length < 5) return;
    const controller = new AbortController();
    const fetchSimplified = async () => {
      setLoadingSimplified(true);
      setErrorSimplified(null);
      try {
        const res = await fetch("/api/simplify-text", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, level: beginnerLevel }), signal: controller.signal,
        });
        const data = await res.json();
        if (controller.signal.aborted) return;
        if (!res.ok || !data.simplifiedText || data.level !== beginnerLevel) throw new Error(data.error || "Hasil level tidak sesuai.");
        setSimplified({ ...data, source: text });
      } catch (error) {
        if (!controller.signal.aborted) setErrorSimplified(error instanceof Error ? error.message : "Gagal menyederhanakan teks.");
      } finally {
        if (!controller.signal.aborted) setLoadingSimplified(false);
      }
    };
    void fetchSimplified();
    return () => controller.abort();
  }, [isBeginnerMode, isVisible, beginnerLevel, text]);

  // Syntax owns a source-scoped session; unmount aborts pending work.
  if (showSyntax) return <SyntaxAnalysis key={text} text={text} active />;

  // Render Teks sesuai level
  if (isBeginnerMode) {
    if (loadingSimplified) {
      return (
        <div ref={containerRef} className="relative">
          {beginnerLayout !== "inline" && <CulturalTextRenderer text={text} references={culturalRefs} idioms={idioms} />}
          <div className="flex items-center gap-2 text-brand italic mt-2 text-sm bg-brand/5 p-2 rounded-lg">
            <Loader2 className="w-4 h-4 animate-spin" /> Menyederhanakan teks ({beginnerLevel})...
          </div>
        </div>
      );
    }
    
    if (errorSimplified) {
      return (
        <div ref={containerRef} className="relative">
          {beginnerLayout !== "inline" && <CulturalTextRenderer text={text} references={culturalRefs} idioms={idioms} />}
          <div className="text-red-500 italic mt-2 text-sm bg-red-500/5 p-2 rounded-lg">
            {errorSimplified}
          </div>
        </div>
      );
    }

    if (simplifiedText) {
      if (beginnerLayout === "inline") {
        return (
          <div ref={containerRef} className="text-brand dark:text-brand-hover">
            <CulturalTextRenderer text={simplifiedText} references={[]} />
            {badge}
          </div>
        );
      }
      
      if (beginnerLayout === "below") {
        return (
          <div ref={containerRef}>
            <CulturalTextRenderer text={text} references={culturalRefs} idioms={idioms} />
            <div className="mt-3 p-4 bg-brand/10 border-l-4 border-brand rounded-r-xl text-brand dark:text-brand-hover">
              <span className="text-xs font-bold uppercase tracking-wider block mb-1 opacity-70">Sederhana ({beginnerLevel})</span>
              <CulturalTextRenderer text={simplifiedText} references={[]} />
            {badge}
            </div>
          </div>
        );
      }

      if (beginnerLayout === "split") {
        return (
          <div ref={containerRef} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="pr-4 border-r border-border/50">
              <CulturalTextRenderer text={text} references={culturalRefs} idioms={idioms} />
            </div>
            <div className="text-brand dark:text-brand-hover">
              <CulturalTextRenderer text={simplifiedText} references={[]} />
            {badge}
            </div>
          </div>
        );
      }
    }
  }

  // Render Inspect Mode
  if (isInspectMode && onSentenceInspect) {
    // Split text into sentences safely using lookbehind to avoid dropping text
    const sentences = text.split(/(?<=[.!?]["']?)\s+/).filter(Boolean);
    
    return (
      <div ref={containerRef}>
        {sentences.map((sentence, idx) => (
          <span key={idx}>
            <span 
              onClick={(e) => {
                e.stopPropagation();
                onSentenceInspect(sentence.trim());
              }}
              className="cursor-pointer hover:bg-brand/20 active:bg-brand/30 transition-colors rounded-md decoration-brand/30 underline decoration-dotted underline-offset-4"
              title="Bedah kalimat"
            >
              <CulturalTextRenderer text={sentence} references={culturalRefs} />
            </span>
            {idx < sentences.length - 1 ? ' ' : ''}
          </span>
        ))}
      </div>
    );
  }

  // Normal Render
  return (
    <div ref={containerRef}>
      <CulturalTextRenderer text={text} references={culturalRefs} idioms={idioms} />
    </div>
  );
}

export default memo(InteractiveParagraph);
