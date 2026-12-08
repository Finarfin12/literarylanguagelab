export type ListeningAudioState = {
  status: "idle" | "loading" | "playing" | "paused" | "error";
  rate: number;
  message: string;
};

type AudioPort = Pick<HTMLAudioElement, "play" | "pause" | "load" | "src" | "currentTime" | "playbackRate" | "paused" | "addEventListener" | "removeEventListener">;
type SpeechPort = Pick<SpeechSynthesis, "speak" | "pause" | "resume" | "cancel">;
export type ListeningAudioOptions = {
  source: string;
  text: string;
  audioFactory: (source: string) => AudioPort;
  speech?: SpeechPort;
  utteranceFactory: (text: string) => SpeechSynthesisUtterance;
  onState: (state: ListeningAudioState) => void;
  onStart: () => void;
};

/** One owner per source. Disposed controllers and old speech/play callbacks are inert. */
export function createListeningAudio(options: ListeningAudioOptions) {
  const browser = options.source === "browser-tts";
  let audio: AudioPort | undefined;
  let utterance: SpeechSynthesisUtterance | undefined;
  let disposed = false;
  let generation = 0;
  let state: ListeningAudioState = { status: "idle", rate: 1, message: "" };
  const update = (patch: Partial<ListeningAudioState>) => {
    if (disposed) return;
    state = { ...state, ...patch };
    options.onState({ ...state });
  };
  const fail = () => update({ status: "error", message: "Audio belum dapat diputar. Coba putar lagi atau gunakan audio lain." });
  const cancelSpeech = () => {
    generation++;
    if (utterance) {
      utterance.onstart = utterance.onend = utterance.onerror = null;
      utterance = undefined;
      options.speech?.cancel();
    }
  };
  const ended = () => update({ status: "idle" });
  const playing = () => {
    if (audio?.paused) return;
    const nativeStart = !!audio && (state.status === "idle" || state.status === "error");
    update({ status: "playing", message: "" });
    if (nativeStart) options.onStart();
  };
  const paused = () => { if (state.status !== "idle") update({ status: "paused" }); };
  if (!browser) {
    audio = options.audioFactory(options.source);
    audio.addEventListener("ended", ended);
    audio.addEventListener("error", fail);
    audio.addEventListener("play", playing);
    audio.addEventListener("pause", paused);
  }

  const startSpeech = () => {
    cancelSpeech();
    if (!options.speech || !options.text.trim()) {
      update({ status: "error", message: "Suara browser tidak tersedia. Gunakan browser yang mendukung suara atau unggah audio." });
      return;
    }
    const id = generation;
    try {
      utterance = options.utteranceFactory(options.text);
      utterance.lang = "en-US";
      utterance.rate = state.rate;
      utterance.onstart = () => { if (id === generation && state.status !== "paused") playing(); };
      utterance.onend = () => {
        if (id !== generation || disposed) return;
        utterance = undefined;
        ended();
      };
      utterance.onerror = () => { if (id === generation) { utterance = undefined; fail(); } };
      update({ status: "loading", message: "" });
      options.speech.resume();
      options.speech.speak(utterance);
      options.onStart();
    } catch { fail(); }
  };
  const startAudio = () => {
    if (!audio) return;
    const id = ++generation;
    const fresh = state.status !== "paused";
    update({ status: "loading", message: "" });
    try {
      audio.playbackRate = state.rate;
      void audio.play().then(() => {
        if (disposed || id !== generation) return;
        playing();
        if (fresh) options.onStart();
      }).catch(() => { if (id === generation) fail(); });
    } catch { fail(); }
  };
  const stop = () => {
    if (disposed) return;
    cancelSpeech();
    if (audio) { audio.pause(); audio.currentTime = 0; }
    update({ status: "idle", message: "" });
  };
  return {
    play() {
      if (disposed || state.status === "playing" || state.status === "loading") return;
      if (!browser) { startAudio(); return; }
      if (state.status === "paused" && utterance) {
        try { options.speech?.resume(); playing(); } catch { fail(); }
      } else startSpeech();
    },
    pause() {
      if (disposed || !["playing", "loading"].includes(state.status)) return;
      try {
        if (browser) options.speech?.pause();
        else { generation++; audio?.pause(); }
        update({ status: "paused" });
      } catch { fail(); }
    },
    replay() {
      if (disposed) return;
      stop();
      if (browser) startSpeech();
      else startAudio();
    },
    setRate(rate: number) {
      if (disposed || ![0.75, 1, 1.25].includes(rate)) return;
      const wasPlaying = state.status === "playing" || state.status === "loading";
      const wasPaused = state.status === "paused";
      try {
        if (audio) audio.playbackRate = rate;
        update({ rate });
        if (browser && (wasPlaying || wasPaused)) {
          cancelSpeech();
          if (wasPlaying) startSpeech();
          else update({ status: "idle" });
          update({ message: wasPlaying ? "Kecepatan berubah. Suara browser dimulai kembali dari awal." : "Kecepatan berubah. Pemutaran berikutnya dimulai dari awal." });
        }
      } catch { fail(); }
    },
    stop,
    dispose() {
      if (disposed) return;
      // Invalidate before pause/load: their events must not publish during teardown.
      disposed = true;
      cancelSpeech();
      if (audio) {
        audio.removeEventListener("ended", ended);
        audio.removeEventListener("error", fail);
        audio.removeEventListener("play", playing);
        audio.removeEventListener("pause", paused);
        audio.pause(); audio.src = ""; audio.load();
      }
    },
  };
}
