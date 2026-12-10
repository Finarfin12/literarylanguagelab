"use client";
import { IconButton } from "@/components/ui/Tip";


import { useState, useEffect, Suspense, useEffectEvent } from "react";
import { Search, Volume2, BookMarked, Loader2, Sparkles, AlertCircle, Mic, MicOff } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { useSearchParams } from "next/navigation";
import Swal from "sweetalert2";
import { useSpeechToText } from "@/hooks/useSpeechToText";

function SearchParamHandler({ onSearch }: { onSearch: (w: string) => void }) {
  const params = useSearchParams();
  const triggerSearch = useEffectEvent((w: string) => {
    onSearch(w);
  });
  useEffect(() => {
    const w = params.get("word");
    if (w) {
      triggerSearch(w);
    }
  }, [params]);
  return null;
}

export default function LexiconSearchPage() {
  const [word, setWord] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{dictionary?:{word:string;phonetic?:string;phonetics:{audio?:string}[];meanings:{partOfSpeech:string;definitions:{definition:string;example?:string}[]}[]}[];translation?:string;synonyms?:string[];rhymes?:string[];dictionaryStatus?:string} | null>(null);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  const { isRecording, isProcessing, transcript, startRecording, stopRecording } = useSpeechToText({
    onComplete: (speechText) => {
      setWord(speechText);
      performSearch(speechText);
    }
  });

  const performSearch = async (targetWord: string) => {
    if (!targetWord.trim()) return;

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch("/api/lexicon-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word: targetWord })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setResult(data);
    } catch (caught) {
      const err = caught instanceof Error ? caught : new Error(typeof caught === "object" && caught !== null && "message" in caught ? String(caught.message) : "Terjadi kesalahan.");
      Swal.fire({
        icon: 'error',
        title: 'Oops...',
        text: err.message || 'Gagal mencari kata tersebut.',
        background: '#1a1a1a',
        color: '#fff'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(word);
  };

  const autoSearch = (w: string) => {
    setWord(w);
    performSearch(w);
  };

  const playAudio = (url: string, fallbackText: string) => {
    if (url) {
      const fullUrl = url.startsWith("//") ? `https:${url}` : url;
      const audio = new Audio(fullUrl);
      audio.play().catch(e => {
        console.error("Audio play failed, falling back to TTS", e);
        if (window.speechSynthesis) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(fallbackText);
          utterance.lang = "en-US";
          window.speechSynthesis.speak(utterance);
        }
      });
    } else if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(fallbackText);
      utterance.lang = "en-US";
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSaveToLexicon = async () => {
    if (!result || !result.dictionary || result.dictionary.length === 0) return;
    setSaving(true);
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Anda harus login untuk menyimpan kata.");

      const dictData = result.dictionary[0];
      const meaning = dictData.meanings[0]?.definitions[0]?.definition || "Tidak ada definisi";
      
      // Ensure profile exists to satisfy foreign key constraints
      await supabase.from("profiles").upsert({ id: user.id }, { onConflict: 'id' }).select();

      const { error } = await supabase.from("vocabulary").insert({
        user_id: user.id,
        word: dictData.word,
        definition: meaning,
        context_sentence: result.translation ? `Terjemahan: ${result.translation}` : null,
      });

      if (error) throw error;

      Swal.fire({
        icon: 'success',
        title: 'Tersimpan!',
        text: `'${dictData.word}' berhasil ditambahkan ke Lexicon Anda.`,
        background: '#1a1a1a',
        color: '#fff',
        timer: 2000,
        showConfirmButton: false
      });
    } catch (caught) {
      const err = caught instanceof Error ? caught : new Error(typeof caught === "object" && caught !== null && "message" in caught ? String(caught.message) : "Terjadi kesalahan.");
      Swal.fire({
        icon: 'error',
        title: 'Gagal Menyimpan',
        text: err.message,
        background: '#1a1a1a',
        color: '#fff'
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto min-h-full animate-in fade-in slide-in-from-bottom-4 duration-500">
      <Suspense fallback={null}>
        <SearchParamHandler onSearch={autoSearch} />
      </Suspense>
      
      <div className="mb-10 text-center">
        <h1 className="text-[28px] md:text-4xl leading-[1.15] font-serif font-medium text-foreground flex items-center justify-center gap-3">
          <BookMarked className="w-8 h-8 text-brand-ink" />
          Lexicon Search Engine
        </h1>
        <p className="text-muted-foreground mt-2 text-lg">Cari definisi, pelafalan, sinonim, rima, dan terjemahan secara instan.</p>
      </div>

      <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto mb-12 group">
        <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
          <Search className="h-6 w-6 text-muted-foreground group-focus-within:text-brand-ink transition-colors" />
        </div>
        <input
          type="text"
          value={isRecording && transcript ? transcript : word}
          onChange={(e) => setWord(e.target.value)}
          placeholder="Ketik atau sebutkan kata bahasa Inggris di sini..."
          className="w-full pl-14 pr-40 py-5 bg-card border border-foreground/20 rounded-card text-foreground text-xl focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition-all placeholder:text-muted-foreground"
        />
        <div className="absolute inset-y-2 right-2 flex items-center gap-2">
          <IconButton
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            tip="Dikte Kata"
            className={`p-3 rounded-control transition-all ${
              isRecording 
                ? "bg-danger text-on-brand animate-pulse" 
                : "bg-muted text-muted-foreground hover:bg-brand-tint hover:text-brand-ink"
            }`}
          >
            {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </IconButton>
          <button
            type="submit"
            disabled={loading || !word.trim() || isRecording || isProcessing}
            className="px-6 py-3 bg-brand-solid hover:bg-brand/90 text-on-brand font-bold rounded-control transition-all disabled:opacity-50 flex items-center gap-2 h-full"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Cari"}
          </button>
        </div>
      </form>

      {result && result.dictionary && result.dictionary.length > 0 && (
        <div className="bg-card border border-border rounded-card p-4 md:p-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
          
          {/* Header Section */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 border-b border-border pb-8">
            <div>
              <h2 className="text-3xl md:text-5xl font-serif font-medium text-brand-ink mb-2">{result.dictionary[0].word}</h2>
              <div className="flex items-center gap-4 text-muted-foreground">
                <span className="font-mono text-lg">{result.dictionary[0].phonetic}</span>
                
                {result.dictionary[0].phonetics?.find((p) => p.audio)?.audio ? (
                  <IconButton
                    onClick={() => playAudio(result.dictionary?.[0]?.phonetics.find((p) => p.audio)?.audio ?? "", result.dictionary?.[0]?.word ?? "")}
                    className="p-2 hover:bg-muted rounded-full transition-colors text-brand-ink"
                    tip="Dengarkan pelafalan"
                  >
                    <Volume2 className="w-5 h-5" />
                  </IconButton>
                ) : (
                  <IconButton
                    onClick={() => playAudio("", result.dictionary?.[0]?.word ?? "")}
                    className="p-2 hover:bg-muted rounded-full transition-colors text-brand-ink"
                    tip="Dengarkan pelafalan"
                  >
                    <Volume2 className="w-5 h-5" />
                  </IconButton>
                )}
              </div>
            </div>
            
            <button
              onClick={handleSaveToLexicon}
              disabled={saving}
              className="px-6 py-3 bg-muted hover:bg-muted border border-border rounded-control transition-all flex items-center gap-2 font-medium"
            >
              {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <BookMarked className="w-5 h-5 text-brand-ink" />}
              Simpan ke Lexicon
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            {/* Left Column: Dictionary Definitions */}
            <div className="lg:col-span-2 space-y-8">
              {result.dictionary[0].meanings.map((meaning, idx: number) => (
                <div key={idx} className="space-y-4">
                  <h3 className="text-xl font-bold text-foreground flex items-center gap-2 italic">
                    <div className="w-2 h-2 rounded-full bg-brand/50"></div>
                    {meaning.partOfSpeech}
                  </h3>
                  <ul className="space-y-4 pl-6">
                    {meaning.definitions.slice(0, 3).map((def, i: number) => (
                      <li key={i} className="list-disc text-muted-foreground text-lg leading-relaxed marker:text-muted-foreground">
                        {def.definition}
                        {def.example && (
                          <div className="mt-2 text-brand/80 italic text-base border-l-2 border-brand/20 pl-4 py-1">
                            &quot;{def.example}&quot;
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Right Column: API Integrations */}
            <div className="space-y-6">
              
              {/* LibreTranslate */}
              <div className="bg-muted border border-border rounded-card p-6">
                <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-warning-ink" />
                  Terjemahan
                </h4>
                {result.translation ? (
                  <p className="text-xl font-serif text-foreground">{result.translation}</p>
                ) : (
                  <p className="text-muted-foreground italic text-sm">Gagal memuat terjemahan.</p>
                )}
              </div>

              {/* Datamuse: Synonyms */}
              <div className="bg-muted border border-border rounded-card p-6">
                <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-brand-ink" />
                  Sinonim
                </h4>
                {result.synonyms && result.synonyms.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {result.synonyms.map((syn: string, i: number) => (
                      <span key={i} className="px-3 py-1 bg-muted text-brand-ink text-sm rounded-lg border border-border">
                        {syn}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground italic text-sm">Tidak ada sinonim.</p>
                )}
              </div>

              {/* Datamuse: Rhymes */}
              <div className="bg-muted border border-border rounded-card p-6">
                <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-foreground" />
                  Rima (Rhymes)
                </h4>
                {result.rhymes && result.rhymes.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {result.rhymes.map((rhy: string, i: number) => (
                      <span key={i} className="px-3 py-1 bg-muted text-foreground text-sm rounded-lg border border-border">
                        {rhy}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground italic text-sm">Tidak ada rima.</p>
                )}
              </div>

            </div>
          </div>

        </div>
      )}

      {result && (!result.dictionary || result.dictionary.length === 0) && (
        <div className="text-center py-20 bg-card border border-border rounded-card mt-8">
          <AlertCircle className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          {result.dictionaryStatus === "unavailable" ? (
            <>
              <h2 className="text-2xl font-serif text-muted-foreground">Layanan kamus sedang tidak dapat dihubungi.</h2>
              <p className="text-muted-foreground mt-2">Kata ini belum tentu salah eja. Coba lagi beberapa saat lagi.</p>
              <button
                type="button"
                onClick={() => performSearch(word)}
                className="mt-6 min-h-[44px] px-6 bg-brand-solid text-on-brand font-bold rounded-control"
              >
                Coba lagi
              </button>
            </>
          ) : (
            <>
              <h2 className="text-2xl font-serif text-muted-foreground">Kata tidak ditemukan di kamus.</h2>
              <p className="text-muted-foreground mt-2">Coba periksa kembali ejaan kata yang Anda masukkan.</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
