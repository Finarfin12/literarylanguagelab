"use client";

import Markdown from "@/components/ui/Markdown";
import { useState, useEffect } from "react";
import { BookOpen, PenLine, BookMarked, Headphones, ChevronRight, Trophy, Loader2, RotateCcw, Volume2, CheckCircle2, XCircle, ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";

type Section = 'reading' | 'grammar' | 'vocabulary' | 'listening';

interface Question {
  passage?: string;
  audio_text?: string;
  question: string;
  options: string[];
}

const SECTIONS: { id: Section; label: string; icon: typeof BookOpen; color: string; questions: number }[] = [
  { id: 'reading', label: 'Reading', icon: BookOpen, color: 'text-foreground', questions: 3 },
  { id: 'grammar', label: 'Grammar', icon: PenLine, color: 'text-foreground', questions: 3 },
  { id: 'vocabulary', label: 'Vocabulary', icon: BookMarked, color: 'text-foreground', questions: 2 },
  { id: 'listening', label: 'Listening', icon: Headphones, color: 'text-foreground', questions: 2 },
];

const CEFR_DESCRIPTIONS: Record<string, { title: string; desc: string }> = {
  A1: { title: "Beginner", desc: "Anda baru memulai perjalanan bahasa Inggris. Fokus pada kosakata dasar dan kalimat sederhana!" },
  A2: { title: "Elementary", desc: "Anda sudah memahami frasa dan ekspresi yang sering digunakan. Terus tingkatkan!" },
  B1: { title: "Intermediate", desc: "Anda bisa berkomunikasi dalam situasi sehari-hari. Saatnya menjelajahi sastra!" },
  B2: { title: "Upper Intermediate", desc: "Anda memahami teks kompleks. Mulai dalami keindahan bahasa sastra klasik." },
  C1: { title: "Advanced", desc: "Kemampuan bahasa Inggris Anda sudah sangat baik. Siap untuk analisis sastra mendalam!" },
  C2: { title: "Mastery", desc: "Anda menguasai bahasa Inggris di level tertinggi. Anda adalah penjaga kata-kata sejati!" },
};

const LEVEL_COLORS: Record<string, string> = {
  A1: "from-sky-500 to-blue-600",
  A2: "from-emerald-500 to-teal-600",
  B1: "from-amber-500 to-orange-600",
  B2: "from-purple-500 to-violet-600",
  C1: "from-rose-500 to-pink-600",
  C2: "from-yellow-400 to-amber-500",
};

export default function PlacementTestPage() {
  const [phase, setPhase] = useState<'intro' | 'testing' | 'result'>('intro');
  const [currentSectionIdx, setCurrentSectionIdx] = useState(0);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [manualResult, setManualResult] = useState(false);
  const [question, setQuestion] = useState<Question | null>(null);
  const [serverData, setServerData] = useState<{ correct: string; explanation_id: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [finalResult, setFinalResult] = useState<{
    finalLevel: string;
    scores: { reading: number; grammar: number; vocabulary: number; listening: number; total: number };
  } | null>(null);
  const [manualLevel, setManualLevel] = useState('');
  const [profileLevel, setProfileLevel] = useState<string | null>(null);
  const [profileReady, setProfileReady] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const currentSection = SECTIONS[currentSectionIdx];
  const totalQuestions = SECTIONS.reduce((sum, s) => sum + s.questions, 0);
  const answeredQuestions = SECTIONS.slice(0, currentSectionIdx).reduce((sum, s) => sum + s.questions, 0) + currentQuestionIdx;

  type Snapshot = { sessionId: string; index: number; question: Question | null; feedback: {selected: string; correct: string; explanation_id: string} | null; result: typeof finalResult; complete: boolean; profileLevel?: string | null };
  const applySnapshot = (data: Snapshot) => {
    setSessionId(data.sessionId);
    if(data.profileLevel!==undefined){setProfileLevel(data.profileLevel);setProfileReady(true);}
    try { localStorage.setItem('lll.placement-session.v1',data.sessionId); } catch { /* Device storage is optional. */ }
    if(data.result) { setFinalResult(data.result); setManualLevel(''); setManualResult(false); setPhase('result'); try { localStorage.removeItem('lll.placement-session.v1'); } catch {} return; }
    let offset=data.index, section=0;
    while(section<SECTIONS.length-1&&offset>=SECTIONS[section].questions){offset-=SECTIONS[section].questions;section++;}
    setCurrentSectionIdx(section);setCurrentQuestionIdx(offset);setQuestion(data.question);
    setServerData(data.feedback);setSelectedAnswer(data.feedback?.selected??null);setShowFeedback(!!data.feedback);setPhase('testing');
  };
  const requestSession = async (action: string, extra: Record<string, unknown> = {}) => {
    setLoading(true);setError('');
    try {
      const res=await fetch('/api/placement-test',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...(action==='start'?{}:{sessionId}),...extra})});
      const data=await res.json();if(!res.ok){if(res.status===410){setPhase('intro');setSessionId(null);setQuestion(null);try{localStorage.removeItem('lll.placement-session.v1');}catch{}}throw new Error(data.error||'Tes belum dapat diproses.');}applySnapshot(data);
    }catch(e){setError(e instanceof Error?e.message:'Tes belum dapat diproses.');}finally{setLoading(false);}
  };
  const fetchQuestion = () => requestSession(sessionId?'next':'start');
  useEffect(() => {
    let cancelled=false;
    void (async()=>{
      try {
        const profile=await fetch('/api/placement-test',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'profile'})});
        const data=await profile.json();if(cancelled)return;
        if(!profile.ok)throw new Error(data.error||'Level profil belum dapat dimuat.');
        setProfileLevel(data.profileLevel);setProfileReady(true);
        let id: string|null=null;try{id=localStorage.getItem('lll.placement-session.v1');}catch{}
        if(!id)return;
        const res=await fetch('/api/placement-test',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'resume',sessionId:id})});
        const snapshot=await res.json();if(cancelled)return;
        if(res.ok)applySnapshot(snapshot);else {setError(snapshot.error||'Sesi tidak tersedia.');try{localStorage.removeItem('lll.placement-session.v1');}catch{}}
      } catch(e){if(!cancelled)setError(e instanceof Error?e.message:'Sesi belum dapat dimuat. Muat ulang halaman.');}
      finally{if(!cancelled)setLoading(false);}
    })();
    return ()=>{cancelled=true;};
    // Resume once; all subsequent state is supplied by the authenticated server.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.9;
    u.onstart = () => setSpeaking(true);
    u.onend = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
  };

  const handleAnswer = (optionLetter: string) => {
    if(showFeedback||loading)return;
    return requestSession('answer',{index:answeredQuestions,option:optionLetter});
  };
  const handleNext = () => requestSession(answeredQuestions===totalQuestions-1?'submit':'next');
  const handleSetManual = async () => {
    if(!manualLevel||loading)return;
    setLoading(true);setError('');
    try {
      const res=await fetch('/api/placement-test',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'set_level',level:manualLevel})});
      const data=await res.json();if(!res.ok||data.level!==manualLevel)throw new Error(data.error||'Level belum tersimpan.');
      setProfileLevel(data.level);setProfileReady(true);
      setFinalResult({finalLevel:data.level,scores:{reading:0,grammar:0,vocabulary:0,listening:0,total:0}});setManualResult(true);setPhase('result');
      try{localStorage.removeItem('lll.placement-session.v1');}catch{}
    }catch(e){setError(e instanceof Error?e.message:'Level belum tersimpan.');}finally{setLoading(false);}
  };
  const errorNotice=error?<p role="alert" className="my-3 text-sm text-danger">{error}</p>:null;

  const manualControls=(
    <div className="border-t border-border pt-4 mt-4 mb-6">
      <p className="text-sm text-muted-foreground mb-3">Level profil saat ini: <strong>{profileReady?(profileLevel??'Belum dipilih'):'Belum dapat dimuat'}</strong></p>
      <label htmlFor="manual-level" className="block text-sm text-foreground mb-2">Pilih level belajar</label>
      <div className="flex flex-col gap-2 items-stretch">
        <select id="manual-level" value={manualLevel} disabled={loading||!profileReady} onChange={e=>setManualLevel(e.target.value)} className="bg-background border border-border rounded-control px-3 py-2 min-h-[44px] text-sm focus:outline-none focus:border-brand-solid">
          <option value="" disabled>Pilih level</option>
          {['A1','A2','B1','B2','C1','C2'].map(l=><option key={l} value={l}>{l} - {CEFR_DESCRIPTIONS[l].title}</option>)}
        </select>
        <button onClick={handleSetManual} disabled={loading||!manualLevel||!profileReady} className="px-4 py-2 min-h-[44px] bg-muted border border-border rounded-control text-sm font-bold text-foreground disabled:opacity-50">
          {loading?'Menyimpan...':'Gunakan level pilihan'}
        </button>
      </div>
    </div>
  );

  // ========== INTRO SCREEN ==========
  if (phase === 'intro') {
    return (
      <div className="min-h-full p-4 md:p-8 flex items-center justify-center">
        <div className="max-w-lg w-full">{errorNotice}
          <div className="bg-card border border-border rounded-card p-6 md:p-10 text-center">
            <div className="inline-flex p-5 bg-muted rounded-full mb-6">
              <Sparkles className="w-10 h-10 text-brand-ink" />
            </div>
            <h1 className="text-[28px] md:text-4xl leading-[1.15] font-serif font-medium text-foreground mb-3">Placement Test</h1>
            <p className="text-muted-foreground mb-8 text-sm md:text-base leading-relaxed">
              Perkirakan level awal bahasa Inggris melalui 10 soal adaptif. Hasil hanya saran dan tidak mengubah level profil. Instrumen belum dikalibrasi, bukan sertifikasi CEFR.
            </p>

            <div className="grid grid-cols-2 gap-3 mb-8">
              {SECTIONS.map(s => (
                <div key={s.id} className="bg-muted rounded-card p-3 flex items-center gap-3">
                  <s.icon className={`w-5 h-5 ${s.color} shrink-0`} />
                  <div className="text-left">
                    <p className="text-xs font-bold text-foreground">{s.label}</p>
                    <p className="text-[10px] text-muted-foreground">{s.questions} soal</p>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => void requestSession('start')}
              disabled={loading||!profileReady}
              className="w-full py-3.5 bg-brand-solid text-on-brand font-bold rounded-card transition-all mb-3 flex items-center justify-center gap-2"
            >
              {loading ? "Memuat sesi..." : "Mulai atau lanjutkan tes"} <ArrowRight className="w-4 h-4" />
            </button>

            {manualControls}
          </div>
        </div>
      </div>
    );
  }

  // ========== TESTING SCREEN ==========
  if (phase === 'testing') {
    const optionLetter = (idx: number) => ['A', 'B', 'C', 'D'][idx];

    return (
      <div className="min-h-full p-4 md:p-8">
        <div className="max-w-2xl mx-auto">{errorNotice}
          {/* Progress Header */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                {currentSection && <currentSection.icon className={`w-5 h-5 ${currentSection.color}`} />}
                <span className="text-sm font-bold text-foreground">{currentSection?.label}</span>
                <span className="text-xs text-muted-foreground">({currentQuestionIdx + 1}/{currentSection?.questions})</span>
              </div>
              <span className="text-xs text-muted-foreground">Soal {answeredQuestions + 1} dari {totalQuestions}</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-muted rounded-full transition-all duration-500"
                style={{ width: `${((answeredQuestions + 1) / totalQuestions) * 100}%` }}
              />
            </div>
            {/* Section tabs */}
            <div className="flex gap-1 mt-3">
              {SECTIONS.map((s, i) => (
                <div
                  key={s.id}
                  className={`flex-1 h-1.5 rounded-full transition-colors ${
                    i < currentSectionIdx ? 'bg-brand' : i === currentSectionIdx ? 'bg-brand/50' : 'bg-muted'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Question Card */}
          <div className="bg-card border border-border rounded-card p-6 md:p-8 ">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-brand-ink mb-4" />
                <p className="text-sm text-muted-foreground">Menyiapkan soal...</p>
              </div>
            ) : question ? (
              <div className="space-y-6">
                {/* Passage (for reading) */}
                {question.passage && (
                  <div className="bg-muted/50 border border-border rounded-card p-4 md:p-5">
                    <p className="text-sm text-muted-foreground font-bold uppercase tracking-wider mb-2">Bacaan:</p>
                    <p className="text-sm md:text-base text-foreground leading-relaxed italic font-serif">{question.passage}</p>
                  </div>
                )}

                {/* Audio (for listening) */}
                {question.audio_text && (
                  <div className="bg-muted/50 border border-border rounded-card p-4 md:p-5 text-center">
                    <p className="text-sm text-muted-foreground font-bold uppercase tracking-wider mb-3">Dengarkan Audio:</p>
                    <button
                      onClick={() => speakText(question.audio_text!)}
                      className={`inline-flex items-center gap-2 px-5 py-3 rounded-card font-bold transition-all ${
                        speaking
                          ? 'bg-brand-solid text-on-brand animate-pulse'
                          : 'bg-brand-tint text-brand-ink hover:bg-brand-tint'
                      }`}
                    >
                      <Volume2 className="w-5 h-5" />
                      {speaking ? 'Sedang Memutar...' : 'Putar Audio'}
                    </button>
                    {!showFeedback && (
                      <p className="text-xs text-muted-foreground mt-2">Klik tombol di atas untuk mendengarkan, lalu jawab pertanyaan.</p>
                    )}
                  </div>
                )}

                {/* Question */}
                <h2 className="text-base md:text-lg font-bold text-foreground">{question.question}</h2>

                {/* Options */}
                <div className="space-y-3">
                  {question.options.map((opt, i) => {
                    const letter = optionLetter(i);
                    const isSelected = selectedAnswer === letter;
                    const isCorrect = serverData?.correct === letter;
                    let optClass = 'bg-muted border-border hover:border-brand/50 hover:bg-muted/80 cursor-pointer';

                    if (showFeedback) {
                      if (isCorrect) optClass = 'bg-muted border-border ring-2 ring-border';
                      else if (isSelected && !isCorrect) optClass = 'bg-muted border-border ring-2 ring-border';
                      else optClass = 'bg-muted border-border opacity-50';
                    } else if (isSelected) {
                      optClass = 'bg-brand-tint border-brand/50 ring-2 ring-brand/30';
                    }

                    return (
                      <button
                        key={i}
                        onClick={() => handleAnswer(letter)}
                        disabled={showFeedback || loading}
                        className={`w-full text-left p-4 rounded-card border transition-all flex items-center gap-3 ${optClass}`}
                      >
                        <span className={`w-8 h-8 rounded-control flex items-center justify-center text-sm font-bold shrink-0 ${
                          showFeedback && isCorrect ? 'bg-brand-solid text-on-brand'
                          : showFeedback && isSelected && !isCorrect ? 'bg-danger text-on-brand'
                          : 'bg-background border border-border text-muted-foreground'
                        }`}>
                          {showFeedback && isCorrect ? <CheckCircle2 className="w-4 h-4" />
                          : showFeedback && isSelected && !isCorrect ? <XCircle className="w-4 h-4" />
                          : letter}
                        </span>
                        <span className="text-sm text-foreground">{opt.replace(/^[A-D]\.\s*/, '')}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Feedback */}
                {showFeedback && serverData && (
                  <div className={`rounded-card p-4 border ${
                    selectedAnswer === serverData.correct
                      ? 'bg-brand-tint border-brand/30'
                      : 'bg-danger-tint border-danger/30'
                  }`}>
                    <p className={`text-sm font-bold mb-1 ${
                      selectedAnswer === serverData.correct ? 'text-brand-ink' : 'text-danger'
                    }`}>
                      {selectedAnswer === serverData.correct ? '✅ Benar!' : '❌ Kurang Tepat'}
                    </p>
                    <div className="text-xs text-muted-foreground"><Markdown>{serverData.explanation_id}</Markdown></div>
                  </div>
                )}

                {/* Next Button */}
                {showFeedback && (
                  <button
                    onClick={handleNext}
                    disabled={loading}
                    className="w-full py-3.5 bg-brand-solid text-on-brand font-bold rounded-card transition-all flex items-center justify-center gap-2"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> :
                      currentSectionIdx === SECTIONS.length - 1 && currentQuestionIdx + 1 === currentSection.questions
                        ? <>Lihat Hasil <Trophy className="w-4 h-4" /></>
                        : <>Soal Berikutnya <ChevronRight className="w-4 h-4" /></>
                    }
                  </button>
                )}
              </div>
            ) : (
              <div className="text-center py-16">
                <p className="text-muted-foreground">Gagal memuat soal.</p>
                <button onClick={fetchQuestion} className="mt-4 px-4 py-2 bg-brand-solid text-on-brand rounded-control text-sm">
                  <RotateCcw className="w-4 h-4 inline mr-1" /> Coba Lagi
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ========== RESULT SCREEN ==========
  if (phase === 'result' && finalResult) {
    const level = finalResult.finalLevel;
    const gradient = LEVEL_COLORS[level] || LEVEL_COLORS.A1;
    const hasScores = !manualResult;

    return (
      <div className="min-h-full p-4 md:p-8 flex items-center justify-center">
        <div className="max-w-lg w-full">{errorNotice}
          <div className="bg-card border border-border rounded-card p-6 md:p-10 text-center">
            <div className="mb-6">
              <div className={`inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br ${gradient}  mb-4`}>
                <span className="text-3xl font-serif font-medium text-white">{level}</span>
              </div>
              <h1 className="text-[28px] md:text-4xl leading-[1.15] font-serif font-medium text-foreground">{manualResult ? "Pilihan level manual" : "Saran titik awal belajar"}</h1>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{manualResult ? "Level ini dipilih sendiri, bukan hasil tes." : "Hasil ini merupakan perkiraan. Pilih level belajar yang paling sesuai untukmu."}</p>
            </div>

            {hasScores && (
              <div className="space-y-3 mb-8">
                {[
                  { label: '📖 Reading', score: finalResult.scores.reading, color: 'bg-brand-solid' },
                  { label: '📝 Grammar', score: finalResult.scores.grammar, color: 'bg-brand-solid' },
                  { label: '📚 Vocabulary', score: finalResult.scores.vocabulary, color: 'bg-brand-solid' },
                  { label: '🎧 Listening', score: finalResult.scores.listening, color: 'bg-brand-solid' },
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-3">
                    <span className="text-xs font-bold text-muted-foreground w-28 text-left">{item.label}</span>
                    <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
                      <div className={`h-full ${item.color} rounded-full transition-all duration-1000`} style={{ width: `${item.score}%` }} />
                    </div>
                    <span className="text-xs font-bold text-foreground w-10 text-right">{item.score}%</span>
                  </div>
                ))}
              </div>
            )}

            {!manualResult && manualControls}
            {manualResult && <p role="status" className="mb-4 text-sm">Level profil saat ini: <strong>{profileLevel}</strong></p>}
            <Link
              href="/dashboard"
              className="block w-full py-3.5 bg-brand-solid text-on-brand font-bold rounded-card transition-all mb-3"
            >
              Kembali ke Dashboard
            </Link>

            <button
              onClick={() => { setPhase('intro'); setSessionId(null); setQuestion(null); setFinalResult(null); setManualLevel(''); setError(''); setCurrentSectionIdx(0); setCurrentQuestionIdx(0); }}
              disabled={loading}
              className="w-full py-3 bg-muted border border-border text-foreground font-bold rounded-card hover:bg-muted/80 transition-colors text-sm"
            >
              <RotateCcw className="w-4 h-4 inline mr-2" />
              Ulang Tes
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
