"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Pause, Play, RotateCcw } from "lucide-react";
import { createListeningAudio, type ListeningAudioState } from "@/lib/listening-audio";

export default function ListeningAudioPlayer({ source, text, stopped, onStart }: {
  source: string; text: string; stopped: boolean; onStart: () => void;
}) {
  const controller = useRef<ReturnType<typeof createListeningAudio> | null>(null);
  const audioElement = useRef<HTMLAudioElement | null>(null);
  const [state, setState] = useState<ListeningAudioState>({ status: "idle", rate: 1, message: "" });
  useEffect(() => {
    const player = createListeningAudio({ source, text,
      audioFactory: url => {
        const audio = audioElement.current ?? new Audio();
        // Effect cleanup releases src; restore it on Strict Mode's second setup.
        audio.src = url;
        return audio;
      },
      speech: typeof window.speechSynthesis === "undefined" ? undefined : window.speechSynthesis,
      utteranceFactory: value => new SpeechSynthesisUtterance(value),
      onState: setState, onStart,
    });
    controller.current = player;
    return () => { player.dispose(); controller.current = null; };
  }, [source, text, onStart]);
  useEffect(() => { if (stopped) controller.current?.stop(); }, [stopped]);
  const active = state.status === "playing" || state.status === "loading";
  return <div className="space-y-3" aria-label="Pemutar audio">
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" disabled={stopped} aria-label={active ? "Jeda audio" : state.status === "paused" ? "Lanjutkan audio" : "Putar audio"}
        onClick={() => active ? controller.current?.pause() : controller.current?.play()}
        className="min-h-14 min-w-14 rounded-full bg-brand-solid text-on-brand flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-4">
        {state.status === "loading" ? <Loader2 className="w-6 h-6 animate-spin" /> : active ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
      </button>
      <button type="button" disabled={stopped} onClick={() => controller.current?.replay()} className="min-h-11 px-3 rounded-control bg-muted flex items-center gap-2"><RotateCcw className="w-4 h-4" />Ulangi</button>
      <button type="button" disabled={stopped} onClick={() => controller.current?.setRate(state.rate === 1 ? 0.75 : state.rate === 0.75 ? 1.25 : 1)}
        aria-label={`Kecepatan ${state.rate} kali`} className="min-h-11 px-3 rounded-control bg-muted font-mono">{state.rate}x</button>
    </div>
    {source !== "browser-tts" && <audio ref={audioElement} src={source} controls={!stopped} controlsList="nodownload noplaybackrate"
      aria-label="Audio: posisi dan volume" className={stopped ? "hidden" : "w-full h-10"} />}
    {source === "browser-tts" && <p className="text-xs text-muted-foreground">Mengubah kecepatan suara browser memulai bacaan dari awal. Jeda dan lanjut mempertahankan posisi bila didukung browser.</p>}
    <p role={state.status === "error" ? "alert" : "status"} aria-live="polite" className="text-sm text-muted-foreground">
      {state.message || ({ idle: "Audio siap.", loading: "Menyiapkan audio…", playing: "Audio diputar.", paused: "Audio dijeda.", error: "Audio gagal diputar." })[state.status]}
    </p>
  </div>;
}
