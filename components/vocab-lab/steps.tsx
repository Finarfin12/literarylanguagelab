"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Volume2, X } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/primitives";
import FocusCard from "@/components/learn/FocusCard";
import { gradeMeaning, gradeTyped, makeCloze, usableExample, type AnswerRecord, type LabWord, type PlanStep } from "@/lib/vocab-lab";

// Satu komponen per format Vocab Lab (V2). Tiap langkah: jawab, lihat umpan balik (aria-live), lalu Lanjut.
// Keyboard (V7): Enter menjawab/lanjut, angka 1-4 memilih. Target sentuh >= 44 px. Tanpa AI.

export interface StepProps {
  /** Dipanggil sekali saat kata dijawab. */
  onAnswered: (records: AnswerRecord[]) => void;
  /** Pindah ke langkah berikutnya. */
  onNext: () => void;
  isLast: boolean;
}

const record = (w: LabWord, format: AnswerRecord["format"], correct: boolean): AnswerRecord => ({
  key: w.key,
  vocabId: w.vocabId,
  word: w.word,
  meaning: w.meaning,
  example: w.example,
  format,
  correct,
  source: w.source,
});

function Feedback({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <div role="status" aria-live="polite" className={`mt-4 flex items-start gap-2 rounded-control px-3 py-2 ${ok ? "bg-brand-tint text-brand-ink" : "bg-danger-tint text-danger"}`}>
      {ok ? <Check className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" /> : <X className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />}
      <span className="font-semibold">{children}</span>
    </div>
  );
}

function NextButton({ onNext, isLast }: { onNext: () => void; isLast: boolean }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <button ref={ref} type="button" onClick={onNext} className={buttonClasses("primary", "mt-4 w-full sm:w-auto min-h-[48px] px-6")}>
      {isLast ? "Lihat hasil" : "Lanjut"}
    </button>
  );
}

/** Penanda format kecil di atas kartu (teks biasa, bukan label kapital). */
function FormatTag({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground mb-2">{children}</p>;
}

// ---------- Kartu ----------

export function KartuStep({ word, onAnswered, onNext }: StepProps & { word: LabWord }) {
  const [flipped, setFlipped] = useState(false);
  const answer = (remembered: boolean) => {
    onAnswered([record(word, "kartu", remembered)]);
    onNext();
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      if (!flipped && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        setFlipped(true);
      } else if (flipped && (e.key === "1" || e.key === "2")) {
        answer(e.key === "2");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flipped]);
  return (
    <FocusCard>
      <FormatTag>Kartu</FormatTag>
      <p className="font-serif text-4xl font-medium text-foreground break-words">{word.word}</p>
      {word.pos && <p className="text-muted-foreground mt-1">{word.pos}</p>}
      {!flipped ? (
        <Button onClick={() => setFlipped(true)} className="mt-6 w-full sm:w-auto min-h-[48px] px-6">Balik kartu</Button>
      ) : (
        <div className="mt-5">
          <p role="status" aria-live="polite" className="text-xl text-foreground">{word.meaning}</p>
          {word.example && <p className="mt-2 text-muted-foreground italic">{word.example}</p>}
          <p className="mt-5 text-foreground font-semibold">Apakah kamu ingat?</p>
          <div className="mt-2 flex flex-col sm:flex-row gap-3">
            <Button variant="secondary" onClick={() => answer(false)} className="min-h-[48px] px-6">Lupa (1)</Button>
            <Button onClick={() => answer(true)} className="min-h-[48px] px-6">Ingat (2)</Button>
          </div>
        </div>
      )}
    </FocusCard>
  );
}

// ---------- Pilihan ganda ----------

export function PilihanStep({ word, options, onAnswered, onNext, isLast }: StepProps & { word: LabWord; options: string[] }) {
  const [picked, setPicked] = useState<number | null>(null);
  const choose = useCallback(
    (i: number) => {
      if (picked !== null || i < 0 || i >= options.length) return;
      setPicked(i);
      onAnswered([record(word, "pilihan", options[i] === word.meaning)]);
    },
    [picked, options, word, onAnswered],
  );
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= options.length) choose(n - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose, options.length]);
  const correct = picked !== null && options[picked] === word.meaning;
  return (
    <FocusCard>
      <FormatTag>Pilihan ganda</FormatTag>
      <p className="font-serif text-4xl font-medium text-foreground break-words">{word.word}</p>
      <p className="mt-1 text-muted-foreground">Pilih arti yang tepat.</p>
      <ul className="mt-4 grid gap-2">
        {options.map((o, i) => {
          const isAnswer = o === word.meaning;
          const state = picked === null ? "" : isAnswer ? "border-brand-ink bg-brand-tint" : picked === i ? "border-danger bg-danger-tint" : "opacity-70";
          return (
            <li key={`${i}-${o}`}>
              <button
                type="button"
                disabled={picked !== null}
                onClick={() => choose(i)}
                className={`w-full min-h-[48px] text-left px-4 py-2 rounded-control border border-border bg-card text-foreground hover:bg-muted transition-colors ${state}`}
              >
                <span className="text-muted-foreground nums mr-2">{i + 1}</span>
                {o}
              </button>
            </li>
          );
        })}
      </ul>
      {picked !== null && (
        <>
          <Feedback ok={correct}>{correct ? "Benar." : `Belum tepat. Artinya: ${word.meaning}`}</Feedback>
          <NextButton onNext={onNext} isLast={isLast} />
        </>
      )}
    </FocusCard>
  );
}

// ---------- Pasangkan ----------

export function PasangkanStep({ words, meanings, onAnswered, onNext, isLast }: StepProps & { words: LabWord[]; meanings: string[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [missed, setMissed] = useState<Set<number>>(new Set());
  const [flash, setFlash] = useState<string | null>(null);
  const done = matched.size === words.length;
  const reported = useRef(false);

  useEffect(() => {
    if (done && !reported.current) {
      reported.current = true;
      onAnswered(words.map((w, i) => record(w, "pasangkan", !missed.has(i))));
    }
  }, [done, missed, onAnswered, words]);

  const pickMeaning = (m: string) => {
    if (selected === null || done) return;
    if (words[selected].meaning === m) {
      setMatched(new Set(matched).add(selected));
      setFlash(`Cocok: ${words[selected].word}.`);
      setSelected(null);
    } else {
      setMissed(new Set(missed).add(selected));
      setFlash("Belum cocok, coba lagi.");
    }
  };

  const usedMeanings = new Set([...matched].map((i) => words[i].meaning));
  return (
    <FocusCard>
      <FormatTag>Pasangkan</FormatTag>
      <p className="text-foreground">Pilih sebuah kata, lalu pilih artinya.</p>
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-6">
        <ul className="grid gap-2" aria-label="Kata">
          {words.map((w, i) => (
            <li key={w.key}>
              <button
                type="button"
                disabled={matched.has(i)}
                aria-pressed={selected === i}
                onClick={() => setSelected(i)}
                className={`w-full min-h-[48px] text-left px-4 py-2 rounded-control border bg-card text-foreground transition-colors ${matched.has(i) ? "border-brand-ink bg-brand-tint" : selected === i ? "border-foreground border-2" : "border-border hover:bg-muted"}`}
              >
                {w.word}
              </button>
            </li>
          ))}
        </ul>
        <ul className="grid gap-2" aria-label="Arti">
          {meanings.map((m) => (
            <li key={m}>
              <button
                type="button"
                disabled={usedMeanings.has(m) || selected === null}
                onClick={() => pickMeaning(m)}
                className={`w-full min-h-[48px] text-left px-4 py-2 rounded-control border bg-card text-foreground transition-colors ${usedMeanings.has(m) ? "border-brand-ink bg-brand-tint" : "border-border hover:bg-muted"}`}
              >
                {m}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <p role="status" aria-live="polite" className="mt-3 text-sm text-muted-foreground min-h-[1.25rem]">{done ? "Semua pasangan cocok." : flash}</p>
      {done && <NextButton onNext={onNext} isLast={isLast} />}
    </FocusCard>
  );
}

// ---------- Ketik, Isi kalimat, Dikte, Terjemahkan ----------

type TypedFormat = "ketik" | "isi" | "dikte" | "terjemah";

function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
}

export function TypedStep({ format, word, onAnswered, onNext, isLast }: StepProps & { format: TypedFormat; word: LabWord }) {
  const [value, setValue] = useState("");
  const [result, setResult] = useState<null | { ok: boolean; near: boolean }>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const cloze = useMemo(() => (format === "isi" ? makeCloze(word.example, word.word) : null), [format, word]);
  const sentence = useMemo(() => (format === "terjemah" ? usableExample(word) : null), [format, word]);

  useEffect(() => {
    inputRef.current?.focus();
    if (format === "dikte") speak(word.word);
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [format, word.word]);

  const check = () => {
    if (result || !value.trim()) return;
    const grade =
      format === "terjemah" ? gradeMeaning(value, word.meaning) : gradeTyped(value, format === "isi" && cloze ? cloze.answers : word.word);
    const ok = grade === "benar";
    setResult({ ok, near: grade === "hampir" });
    onAnswered([record(word, format, ok)]);
  };

  const prompt =
    format === "ketik" ? (
      <>
        <p className="text-xl text-foreground">{word.meaning}</p>
        {word.pos && <p className="text-muted-foreground mt-1">{word.pos}</p>}
        <p className="mt-1 text-muted-foreground">Ketik katanya dalam bahasa Inggris. Huruf pertama: <span className="font-semibold text-foreground">{word.word[0]}</span></p>
      </>
    ) : format === "isi" && cloze ? (
      <>
        <p className="font-serif text-2xl leading-snug text-foreground">{cloze.text}</p>
        <p className="mt-2 text-muted-foreground">Arti kata yang hilang: {word.meaning}</p>
      </>
    ) : format === "dikte" ? (
      <>
        <Button type="button" variant="secondary" onClick={() => speak(word.word)} className="min-h-[48px] px-5">
          <Volume2 className="w-5 h-5" aria-hidden="true" /> Putar lagi
        </Button>
        <p className="mt-2 text-muted-foreground">Dengarkan kata itu, lalu ketik yang kamu dengar.</p>
      </>
    ) : (
      <>
        <p className="font-serif text-2xl leading-snug text-foreground">
          {(sentence ?? word.example ?? "").split(new RegExp(`(\\b${word.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:s|es|ed|d|ing)?\\b)`, "i")).map((part, i) =>
            part.toLowerCase().startsWith(word.word.toLowerCase()) && part.length <= word.word.length + 3 ? <strong key={i} className="font-bold">{part}</strong> : <span key={i}>{part}</span>,
          )}
        </p>
        <p className="mt-2 text-muted-foreground">Tulis arti kata yang ditebalkan dalam bahasa {word.lang === "id" ? "Indonesia" : "Inggris"}.</p>
      </>
    );

  const tag = format === "ketik" ? "Ketik kata" : format === "isi" ? "Isi kalimat" : format === "dikte" ? "Dikte" : "Terjemahkan";
  const expected = format === "terjemah" ? word.meaning : format === "isi" && cloze ? cloze.answers[0] : word.word;
  return (
    <FocusCard>
      <FormatTag>{tag}</FormatTag>
      {prompt}
      <form
        className="mt-4 flex flex-col sm:flex-row gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          check();
        }}
      >
        <label className="sr-only" htmlFor="lab-jawaban">Jawabanmu</label>
        <input
          id="lab-jawaban"
          ref={inputRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={!!result}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className="flex-1 min-h-[48px] rounded-control border border-foreground/30 bg-card px-4 text-foreground focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand disabled:opacity-70"
        />
        {!result && <Button type="submit" disabled={!value.trim()} className="min-h-[48px] px-6">Periksa</Button>}
      </form>
      {result && (
        <>
          <Feedback ok={result.ok}>
            {result.ok ? "Benar." : result.near ? `Hampir. Yang benar: ${expected}` : `Belum tepat. Jawabannya: ${expected}`}
          </Feedback>
          <NextButton onNext={onNext} isLast={isLast} />
        </>
      )}
    </FocusCard>
  );
}

/** Render langkah rencana sesi ke komponen formatnya. */
export function StepView({ step, onAnswered, onNext, isLast }: StepProps & { step: PlanStep }) {
  if (step.kind === "pasangkan") return <PasangkanStep key={step.words.map((w) => w.key).join("|")} words={step.words} meanings={step.meanings} onAnswered={onAnswered} onNext={onNext} isLast={isLast} />;
  const { word, format } = step;
  if (format === "kartu") return <KartuStep key={word.key} word={word} onAnswered={onAnswered} onNext={onNext} isLast={isLast} />;
  if (format === "pilihan") return <PilihanStep key={word.key} word={word} options={step.options ?? [word.meaning]} onAnswered={onAnswered} onNext={onNext} isLast={isLast} />;
  return <TypedStep key={word.key + format} format={format} word={word} onAnswered={onAnswered} onNext={onNext} isLast={isLast} />;
}
