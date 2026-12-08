"use client";
import ListeningAudioPlayer from "@/components/listening/ListeningAudioPlayer";
import { scoreListeningDictation, isReportableListeningScore } from "@/lib/listening-score";


import { useState, useRef, useEffect, useCallback } from "react";
import { Headphones, Loader2, Upload, FileAudio, CheckCircle, XCircle, Trophy, RefreshCw, Volume2 } from "lucide-react";
import Swal from "sweetalert2";

type Level = "A1" | "A2" | "B1" | "B2";
type Mode = "quiz" | "dictation";

interface Question {
  question: string;
  options: string[];
  correct: string;
}

interface TestData {
  title: string;
  passage: string;
  questions: Question[];
}

const LEVELS: { id: Level; label: string; color: string; bg: string; border: string }[] = [
  { id: "A1", label: "Beginner", color: "text-foreground", bg: "bg-muted", border: "border-border" },
  { id: "A2", label: "Elementary", color: "text-brand-ink", bg: "bg-brand-tint", border: "border-brand/30" },
  { id: "B1", label: "Intermediate", color: "text-foreground", bg: "bg-muted", border: "border-border" },
  { id: "B2", label: "Upper Int.", color: "text-foreground", bg: "bg-muted", border: "border-border" },
];

export default function ListeningTestPage() {
  const [level, setLevel] = useState<Level>("A2");
  const [mode, setMode] = useState<Mode>("quiz");
  const [loading, setLoading] = useState(false);
  const [testData, setTestData] = useState<TestData | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  
  const [replayCount, setReplayCount] = useState(0);
  const countPlayback = useCallback(() => setReplayCount(count => count + 1), []);
  const requestRef = useRef<AbortController | null>(null);
  const requestGeneration = useRef(0);

  // Quiz State
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [dictationAnswer, setDictationAnswer] = useState("");
  const [showResults, setShowResults] = useState(false);
  const [score, setScore] = useState<number | null>(null);

  // Upload State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  useEffect(() => {
    // Cleanup audio URL on unmount
    return () => {
      if (audioUrl && audioUrl.startsWith('blob:')) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  useEffect(() => () => { requestGeneration.current++; requestRef.current?.abort(); }, []);

  const fetchTTS = async (text: string, signal: AbortSignal): Promise<string> => {
    let engine = "browser";
    try { engine = localStorage.getItem("tts_engine") || "browser"; } catch { /* browser audio remains available */ }
    if (engine === "groq") {
      try {
        const res = await fetch("/api/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }), signal });
        if (res.ok) {
          const blob = await res.blob();
          if (signal.aborted) throw new DOMException("Aborted", "AbortError");
          return URL.createObjectURL(blob);
        }
      } catch (error) { if (signal.aborted) throw error; }
    }
    return "browser-tts";
  };

  const generateTest = async () => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    const generation = ++requestGeneration.current;
    setLoading(true);
    setTestData(null);
    setAudioUrl(null);
    setAnswers({});
    setDictationAnswer("");
    setShowResults(false);
    setReplayCount(0);
    setUploadedFileName(null);

    try {
      const res = await fetch("/api/listening-test/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ level, mode }),
        signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (controller.signal.aborted || generation !== requestGeneration.current) return;
      
      const nextAudio = await fetchTTS(data.passage, controller.signal);
      if (controller.signal.aborted || generation !== requestGeneration.current) {
        if (nextAudio.startsWith("blob:")) URL.revokeObjectURL(nextAudio);
        return;
      }
      setTestData(data);
      setAudioUrl(nextAudio);
      
    } catch (err: unknown) {
      if (controller.signal.aborted || generation !== requestGeneration.current) return;
      Swal.fire({ title: "Error", text: err instanceof Error ? err.message : "Latihan belum dapat dimuat.", icon: "error", confirmButtonColor: "#2fa16b" });
    } finally {
      if (generation === requestGeneration.current) setLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("audio/")) {
      Swal.fire({ title: "Error", text: "Mohon unggah file audio (MP3, WAV, dsb).", icon: "error", confirmButtonColor: "#2fa16b" });
      return;
    }

    requestRef.current?.abort();
    requestGeneration.current++;
    const url = URL.createObjectURL(file);
    setAudioUrl(url);
    setUploadedFileName(file.name);
    setMode("dictation");
    setTestData({ title: "Dikte audio manual", passage: "TRANSKRIP_TIDAK_TERSEDIA", questions: [] });
    setAnswers({}); setDictationAnswer(""); setScore(null); setShowResults(false); setReplayCount(0); setLoading(false);
  };

  // Hanya nilai finite yang benar-benar dihitung dikirim; latihan tanpa target tidak dinilai.
  const reportScore = (value: number | null) => {
    if (!isReportableListeningScore(value)) return;
    fetch("/api/skill-evidence", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "listening_test", score: value }),
    }).catch(() => {
      // abaikan jika gagal
    });
  };

  const submitQuiz = () => {
    if (!testData || showResults) return;
    
    if (mode === "quiz") {
      let correct = 0;
      testData.questions.forEach((q, i) => {
        if (answers[i]?.startsWith(q.correct)) correct++;
      });
      const quizScore = testData.questions.length ? Math.round((correct / testData.questions.length) * 100) : null;
      setScore(quizScore);
      reportScore(quizScore);
    } else {
      const value = testData.passage === "TRANSKRIP_TIDAK_TERSEDIA"
        ? null : scoreListeningDictation(testData.passage, dictationAnswer);
      setScore(value);
      reportScore(value);
    }
    
    setShowResults(true);
  };

  return (
    <div className="p-4 sm:p-8 max-w-4xl mx-auto min-h-full animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-8 text-center">
        <h1 className="text-[28px] md:text-4xl leading-[1.15] font-serif font-medium text-foreground flex items-center justify-center gap-3">
          <Headphones className="w-8 h-8 text-brand-ink" />
          Listening Comprehension Test
        </h1>
        <p className="text-muted-foreground mt-2 text-base sm:text-lg">Latih pendengaran Anda dengan audio yang disesuaikan dengan tingkat CEFR.</p>
      </div>

      {/* Configuration Panel */}
      {!testData && !loading && (
        <div className="bg-card border border-border rounded-card p-4 sm:p-8 relative overflow-hidden max-w-2xl mx-auto">
          
          <div className="mb-6">
            <h3 className="text-sm font-bold text-foreground uppercase tracking-wider mb-3">Tingkat Kesulitan (CEFR)</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {LEVELS.map(lvl => (
                <button
                  key={lvl.id}
                  onClick={() => setLevel(lvl.id)}
                  className={`p-3 rounded-card border text-center transition-all ${
                    level === lvl.id ? `${lvl.bg} ${lvl.border} ring-1 ring-${lvl.color.split('-')[1]}-500` : "border-border hover:border-foreground/30 bg-background"
                  }`}
                >
                  <p className={`font-bold text-lg ${level === lvl.id ? lvl.color : "text-foreground"}`}>{lvl.id}</p>
                  <p className="text-xs text-muted-foreground mt-1">{lvl.label}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="mb-8">
            <h3 className="text-sm font-bold text-foreground uppercase tracking-wider mb-3">Mode Latihan</h3>
            <div className="flex gap-3">
              <button
                onClick={() => setMode("quiz")}
                className={`flex-1 p-4 rounded-card border transition-all ${mode === "quiz" ? "bg-brand-tint border-brand/30 ring-1 ring-brand/50" : "bg-background border-border"}`}
              >
                <p className={`font-bold ${mode === "quiz" ? "text-brand-ink" : "text-foreground"}`}>Quiz Pilihan Ganda</p>
                <p className="text-xs text-muted-foreground mt-1">Jawab pertanyaan dari audio.</p>
              </button>
              <button
                onClick={() => setMode("dictation")}
                className={`flex-1 p-4 rounded-card border transition-all ${mode === "dictation" ? "bg-brand-tint border-brand/30 ring-1 ring-brand/50" : "bg-background border-border"}`}
              >
                <p className={`font-bold ${mode === "dictation" ? "text-brand-ink" : "text-foreground"}`}>Dikte (Dictation)</p>
                <p className="text-xs text-muted-foreground mt-1">Ketik apa yang Anda dengar.</p>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <button
              onClick={generateTest}
              className="w-full py-4 bg-brand-solid text-on-brand font-bold rounded-control text-lg transition-all flex items-center justify-center gap-2"
            >
              <Headphones className="w-5 h-5" /> Generate Test Baru
            </button>
            
            <div className="relative flex items-center py-2">
              <div className="flex-grow border-t border-border"></div>
              <span className="flex-shrink-0 mx-4 text-muted-foreground text-sm font-medium">ATAU</span>
              <div className="flex-grow border-t border-border"></div>
            </div>

            <div>
              <input 
                type="file" 
                accept="audio/*" 
                className="hidden" 
                ref={fileInputRef}
                onChange={handleFileUpload}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-3 bg-muted hover:bg-muted/80 text-foreground font-bold rounded-control transition-all flex items-center justify-center gap-2 border border-border"
              >
                <Upload className="w-4 h-4" /> Unggah Audio Manual (Mode Dikte)
              </button>
            </div>
          </div>
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center justify-center py-20 text-brand-ink">
          <Loader2 className="w-12 h-12 animate-spin mb-4" />
          <p className="animate-pulse font-medium">Membangun skenario listening test...</p>
        </div>
      )}

      {/* Active Test Area */}
      {testData && !loading && (
        <div className="space-y-6">
          {/* Audio Player Card */}
          <div className="bg-card border border-border rounded-card p-6 flex flex-col md:flex-row items-center gap-6">
            <div className="w-full md:w-64 shrink-0 rounded-card bg-brand-tint p-4">
              {audioUrl && <ListeningAudioPlayer key={audioUrl + testData.passage} source={audioUrl} text={testData.passage} stopped={showResults} onStart={countPlayback} />}
            </div>

            <div className="flex-1 w-full space-y-4">
              <div>
                <h2 className="text-xl font-bold text-foreground">{testData.title}</h2>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-muted border border-border uppercase tracking-wider">{mode}</span>
                  {!uploadedFileName && <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-brand-tint text-brand-ink border border-brand/20 uppercase tracking-wider">Level {level}</span>}
                  {uploadedFileName && <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-muted text-brand-ink border border-border flex items-center gap-1"><FileAudio className="w-3 h-3" /> {uploadedFileName}</span>}
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-warning-tint text-warning-ink border border-warning-ink/30 uppercase tracking-wider">Diputar {replayCount}x</span>
                  {audioUrl === "browser-tts" && <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-muted text-foreground border border-border uppercase tracking-wider flex items-center gap-1"><Volume2 className="w-3 h-3"/> Browser TTS</span>}
                </div>
              </div>


            </div>
          </div>

          {/* Quiz Mode */}
          {mode === "quiz" && !showResults && (
            <div className="space-y-6">
              {testData.questions.map((q, qIdx) => (
                <div key={qIdx} className="bg-card border border-border rounded-card p-6">
                  <p className="font-bold text-foreground mb-4">
                    <span className="text-brand-ink mr-2">{qIdx + 1}.</span> {q.question}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {q.options.map((opt, oIdx) => {
                      const isSelected = answers[qIdx] === opt;
                      return (
                        <button
                          key={oIdx}
                          onClick={() => setAnswers(prev => ({ ...prev, [qIdx]: opt }))}
                          className={`p-4 rounded-control border text-left text-sm transition-all ${
                            isSelected ? "bg-brand-tint border-brand ring-1 ring-brand/50" : "bg-background border-border hover:border-brand/50 hover:bg-muted"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Dictation Mode */}
          {mode === "dictation" && !showResults && (
            <div className="bg-card border border-border rounded-card p-6">
              <label htmlFor="dictation-answer" className="block font-bold text-foreground mb-4">Ketik transkrip audio</label>
              {testData.passage === "TRANSKRIP_TIDAK_TERSEDIA" && <p className="mb-3 text-sm text-muted-foreground">Audio ini tidak memiliki transkrip acuan. Anda dapat berlatih tanpa nilai.</p>}
              <textarea
                id="dictation-answer"
                value={dictationAnswer}
                onChange={(e) => setDictationAnswer(e.target.value)}
                placeholder="Tulis persis seperti apa yang Anda dengar..."
                className="w-full h-40 bg-background border border-border rounded-control p-4 text-foreground focus:ring-1 focus:ring-brand focus:outline-none resize-none"
              />
            </div>
          )}

          {/* Submit Button */}
          {!showResults && (
            <div className="flex justify-end pt-4">
              <button
                onClick={submitQuiz}
                disabled={(mode === "quiz" && (!testData.questions.length || Object.keys(answers).length < testData.questions.length)) || (mode === "dictation" && !dictationAnswer.trim())}
                className="px-4 md:px-8 py-4 bg-brand-solid text-on-brand font-bold rounded-control disabled:opacity-50 transition-all flex items-center gap-2"
              >
                <CheckCircle className="w-5 h-5" /> Kumpulkan Jawaban
              </button>
            </div>
          )}

          {/* Results Area */}
          {showResults && (
            <div className="bg-card border border-border rounded-card p-4 sm:p-8 animate-in fade-in slide-in-from-bottom-4">
              <div className="text-center mb-8">
                <div className={`inline-flex items-center justify-center w-24 h-24 rounded-full mb-4 ${score === null ? "bg-muted text-muted-foreground" : score >= 80 ? "bg-brand-tint text-brand-ink" : score >= 60 ? "bg-warning-tint text-warning-ink" : "bg-danger-tint text-danger"}`}>
                  {score === null ? <Headphones className="w-12 h-12" /> : <Trophy className="w-12 h-12" />}
                </div>
                <h2 className="text-3xl font-serif font-medium text-foreground">{score === null ? "Latihan tanpa nilai" : `Skor: ${score} / 100`}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{score === null ? "Tidak ada transkrip atau soal acuan untuk menilai jawaban ini." : mode === "dictation" ? "Nilai menunjukkan kecocokan transkrip, bukan ukuran kemampuan menyimak yang terkalibrasi." : "Nilai berdasarkan jawaban kuis ini."}</p>
                <p className="text-muted-foreground mt-2">Anda memutar audio sebanyak {replayCount} kali.</p>
              </div>

              {/* Transcript */}
              {testData.passage !== "TRANSKRIP_TIDAK_TERSEDIA" && (
                <div className="mb-8 p-6 bg-brand-tint border border-brand/20 rounded-card">
                  <h3 className="text-sm font-bold text-brand-ink uppercase tracking-wider mb-3">Transkrip Lengkap</h3>
                  <p className="text-foreground leading-relaxed text-lg">{testData.passage}</p>
                </div>
              )}

              {/* Quiz Results Review */}
              {mode === "quiz" && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-foreground mb-4">Ulasan Jawaban:</h3>
                  {testData.questions.map((q, qIdx) => {
                    const userAnswer = answers[qIdx];
                    const isCorrect = userAnswer?.startsWith(q.correct);
                    return (
                      <div key={qIdx} className={`p-4 rounded-control border ${isCorrect ? "bg-brand-tint border-brand/30" : "bg-danger-tint border-danger/30"}`}>
                        <p className="font-bold text-foreground mb-2">{qIdx + 1}. {q.question}</p>
                        <div className="flex items-center gap-2 text-sm">
                          {isCorrect ? (
                            <><CheckCircle className="w-4 h-4 text-brand-ink" /> <span className="text-brand-ink font-medium">{userAnswer}</span></>
                          ) : (
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-2"><XCircle className="w-4 h-4 text-danger" /> <span className="text-danger line-through">{userAnswer || "Tidak dijawab"}</span></div>
                              <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-brand-ink" /> <span className="text-brand-ink font-medium">Jawaban Benar: {q.options.find(o => o.startsWith(q.correct))}</span></div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-8 flex justify-center">
                <button
                  onClick={() => { setTestData(null); setAudioUrl(null); setShowResults(false); setScore(null); }}
                  className="px-6 py-3 bg-muted hover:bg-muted/80 text-foreground font-bold rounded-control transition-all flex items-center gap-2"
                >
                  <RefreshCw className="w-5 h-5" /> Latihan Lagi
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
