"use client";
import { IconButton } from "@/components/ui/Tip";


// Satu blok teks di reader (paragraf, bait, atau judul bab). Di-memo agar perubahan state
// reader (sidebar terbuka, kata dipilih, TTS paragraf lain) tidak me-render ulang semua blok.

import { memo } from "react";
import { Volume2, VolumeX, Search } from "lucide-react";
import InteractiveParagraph from "./InteractiveParagraph";
import type { CulturalReference, IdiomMark } from "./CulturalTextRenderer";

export interface ReaderUnit {
  type: "heading" | "paragraph" | "verse";
  text: string;
}

interface ReaderBlockProps {
  index: number;
  block: ReaderUnit;
  culturalRefs: CulturalReference[];
  idioms?: IdiomMark[];
  isBeginnerMode: boolean;
  beginnerLevel: string;
  beginnerLayout: "inline" | "below" | "split";
  isInspectMode: boolean;
  showSyntax: boolean;
  speaking: boolean;
  ttsEnabled: boolean;
  lineNumbers: boolean;
  screenReader: boolean;
  onInspect: (sentence: string) => void;
  onToggleSpeech: (text: string, index: number) => void;
  onToggleSyntax: (index: number) => void;
}

function ReaderBlock({
  index,
  block,
  culturalRefs,
  idioms,
  isBeginnerMode,
  beginnerLevel,
  beginnerLayout,
  isInspectMode,
  showSyntax,
  speaking,
  ttsEnabled,
  lineNumbers,
  screenReader,
  onInspect,
  onToggleSpeech,
  onToggleSyntax,
}: ReaderBlockProps) {
  const isHeading = block.type === "heading";
  const isVerse = block.type === "verse";

  return (
    <div id={`block-${index}`} className="flex gap-2 md:gap-4 group" data-block-idx={index}>
      {lineNumbers && !isHeading && (
        <span className="w-8 text-right text-xs opacity-30 select-none pt-2 group-hover:opacity-60" aria-hidden={screenReader ? "true" : "false"}>
          {index + 1}
        </span>
      )}
      <div
        lang="en"
        className={`flex-1 min-w-0 ${
          isHeading
            ? "gutenberg-heading mt-10 mb-6 text-center text-2xl md:text-3xl font-bold"
            : isVerse
              ? "my-6 whitespace-pre-line text-center italic"
              : "my-5 text-left [text-indent:2rem] md:text-justify"
        }`}
        data-block-idx={index}
        role={isHeading ? "heading" : undefined}
        aria-level={isHeading ? 2 : undefined}
      >
        <InteractiveParagraph
          text={block.text}
          culturalRefs={culturalRefs}
          idioms={idioms}
          isBeginnerMode={isBeginnerMode}
          beginnerLevel={beginnerLevel}
          beginnerLayout={beginnerLayout}
          showSyntax={showSyntax}
          isInspectMode={isInspectMode}
          onSentenceInspect={onInspect}
        />
      </div>
      {!isHeading && (
        <div className="w-16 sm:w-11 pt-1 shrink-0 flex flex-col gap-1 items-center justify-start">
          {ttsEnabled && (
            <IconButton
              showLabel label={speaking ? "Hentikan" : "Dengarkan"}
              onClick={() => onToggleSpeech(block.text, index)}
              className={`w-16 sm:w-11 min-h-11 flex flex-col items-center justify-center rounded-control ${speaking ? "opacity-100 bg-brand-tint text-brand-ink animate-pulse" : "md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 bg-muted text-muted-foreground hover:bg-brand/10 hover:text-brand"}`}
              tip={speaking ? "Hentikan suara" : "Dengarkan"}
              aria-label={speaking ? "Hentikan suara" : "Bacakan paragraf"}
            >
              {speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </IconButton>
          )}
          <IconButton
            showLabel label="Bedah sintaksis"
            onClick={() => onToggleSyntax(index)}
            className={`w-16 sm:w-11 min-h-11 flex flex-col items-center justify-center rounded-control ${showSyntax ? "opacity-100 bg-blue-500/20 text-blue-500" : "md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 bg-muted text-muted-foreground hover:bg-blue-500/10 hover:text-blue-500"}`}
            tip={showSyntax ? "Tutup Bedah Sintaksis" : "Bedah Sintaksis"}
            aria-label={showSyntax ? "Tutup bedah sintaksis" : "Bedah sintaksis"}
          >
            <Search className="w-4 h-4" />
          </IconButton>
        </div>
      )}
    </div>
  );
}

export default memo(ReaderBlock);
