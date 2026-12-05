"use client";

import { useState } from "react";
import { Turtle, Volume2 } from "lucide-react";
import { speakText, stopSpeaking } from "@/components/course/speak";

/** Tombol dengar normal dan lambat (K22) untuk kalimat Inggris di pelajaran; memakai mesin suara yang sudah ada. */
export default function ListenButtons({ text }: { text: string }) {
  const [playing, setPlaying] = useState<"normal" | "slow" | null>(null);
  const [failed, setFailed] = useState(false);
  const play = async (slow: boolean) => {
    setFailed(false);
    const kind = slow ? "slow" : "normal";
    if (playing === kind) {
      stopSpeaking();
      setPlaying(null);
      return;
    }
    setPlaying(kind);
    const ok = await speakText(text.slice(0, 600), slow, () => setPlaying(null));
    if (!ok) {
      setPlaying(null);
      setFailed(true);
    }
  };
  const btn = (active: boolean) =>
    `inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-control border text-sm font-semibold transition-colors ${active ? "border-brand-solid bg-brand-tint text-brand-ink" : "border-border bg-card text-foreground hover:bg-muted"}`;
  return (
    <span className="not-italic inline-flex flex-wrap items-center gap-2 font-sans">
      <button type="button" onClick={() => play(false)} aria-pressed={playing === "normal"} className={btn(playing === "normal")}>
        <Volume2 className="w-4 h-4" aria-hidden="true" /> Dengar
      </button>
      <button type="button" onClick={() => play(true)} aria-pressed={playing === "slow"} className={btn(playing === "slow")}>
        <Turtle className="w-4 h-4" aria-hidden="true" /> Pelan
      </button>
      {failed && <span role="status" className="text-xs text-muted-foreground">Perangkat ini belum punya suara.</span>}
    </span>
  );
}
