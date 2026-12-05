"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/primitives";
import FocusCard from "@/components/learn/FocusCard";
import Kala from "@/components/illustrations/Kala";
import { StepView } from "./steps";
import {
  LAB_FORMATS,
  buildSessionResult,
  planSession,
  summaryLine,
  type AnswerRecord,
  type LabSource,
  type LabWord,
  type PlanStep,
  type PoolWord,
} from "@/lib/vocab-lab";

interface LabPayload {
  words: LabWord[];
  pool: PoolWord[];
  filledFromCore: number;
  source: LabSource;
  level: string;
  seed: number;
}

type Phase = "setup" | "loading" | "session" | "summary";

/** Vocab Lab (spek 12, T8): setup, sesi 10 butir dengan tujuh format, dan akhir sesi. Tanpa AI, game, streak, atau poin. */
export default function VocabLab({ saved, due, level }: { saved: number; due: number; level: string }) {
  const [phase, setPhase] = useState<Phase>("setup");
  const [source, setSource] = useState<LabSource>(saved > 0 ? "tersimpan" : "inti");
  const [error, setError] = useState<string | null>(null);
  const [payload, setPayload] = useState<LabPayload | null>(null);
  const [plan, setPlan] = useState<PlanStep[]>([]);
  const [index, setIndex] = useState(0);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [retry, setRetry] = useState(false);
  const [srsMsg, setSrsMsg] = useState<string | null>(null);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const srsSent = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

  const start = useCallback(
    async (src: LabSource) => {
      setPhase("loading");
      setError(null);
      try {
        const res = await fetch(`/api/vocab-lab?source=${src}`, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Gagal mengambil kata.");
        const p = data as LabPayload;
        if (!p.words?.length) {
          setError(src === "tersimpan" ? "Belum ada kata tersimpan yang bisa dilatih. Coba Kosakata Inti." : "Kosakata Inti untuk level ini belum punya arti yang siap dilatih.");
          setPhase("setup");
          return;
        }
        setPayload(p);
        setPlan(planSession(p.words, p.pool, { canSpeak, seed: p.seed }));
        setIndex(0);
        setRecords([]);
        setRetry(false);
        setSrsMsg(null);
        setSaveMsg(null);
        srsSent.current = false;
        setPhase("session");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Gagal mengambil kata.");
        setPhase("setup");
      }
    },
    [canSpeak],
  );

  const onAnswered = useCallback((rs: AnswerRecord[]) => setRecords((prev) => [...prev, ...rs]), []);
  const onNext = useCallback(() => {
    setIndex((i) => {
      if (i + 1 >= plan.length) {
        setPhase("summary");
        return i;
      }
      return i + 1;
    });
  }, [plan.length]);

  const result = useMemo(() => buildSessionResult(records), [records]);

  // V5: jadwal ulang kata tersimpan diperbarui sekali, saat sesi pertama selesai (ulang yang salah hanya latihan tambahan).
  useEffect(() => {
    if (phase !== "summary" || retry || srsSent.current) return;
    srsSent.current = true;
    if (result.srs.length === 0) return;
    fetch("/api/vocab-lab", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ results: result.srs }) })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        setSrsMsg(r.ok ? `Jadwal ulang ${d.updated ?? result.srs.length} kata diperbarui.` : "Jadwal ulang belum tersimpan. Hasil latihan ini tidak hilang, coba lagi nanti.");
      })
      .catch(() => setSrsMsg("Jadwal ulang belum tersimpan. Periksa koneksimu."));
  }, [phase, retry, result.srs]);

  useEffect(() => {
    if (phase === "summary") headingRef.current?.focus();
  }, [phase]);

  const retryWrong = () => {
    if (!payload) return;
    const wrongKeys = new Set(result.wrong.map((w) => w.key));
    const words = payload.words.filter((w) => wrongKeys.has(w.key));
    setPlan(planSession(words, payload.pool, { canSpeak, seed: payload.seed + 17 }));
    setIndex(0);
    setRetry(true);
    setPhase("session");
  };

  const saveToKata = async () => {
    setSaving(true);
    let ok = 0;
    for (const r of result.savable) {
      try {
        const res = await fetch("/api/vocabulary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ word: r.word, definition: r.meaning, contextSentence: r.example, contextSource: "Vocab Lab" }),
        });
        if (res.ok) ok++;
      } catch {
        /* lanjut ke kata berikutnya */
      }
    }
    setSaving(false);
    setSaveMsg(ok === result.savable.length ? `${ok} kata disimpan ke Kata dan masuk jadwal ulang.` : `${ok} dari ${result.savable.length} kata tersimpan. Sisanya gagal, coba lagi.`);
  };

  // ---------- Setup ----------
  if (phase === "setup" || phase === "loading") {
    const options: { key: LabSource; title: string; note: string }[] = [
      {
        key: "tersimpan",
        title: "Kata tersimpan",
        note: saved === 0 ? "Belum ada kata tersimpan." : due > 0 ? `${saved} kata, ${due} sudah waktunya diulang. Yang jatuh tempo didahulukan.` : `${saved} kata, tidak ada yang jatuh tempo. Yang paling lemah dulu.`,
      },
      { key: "inti", title: `Kosakata Inti level ${level}`, note: "Kata yang paling sering dipakai. Tidak masuk jadwal ulang kecuali kamu menyimpannya." },
    ];
    return (
      <div>
        <FocusCard>
          <h2 className="font-serif text-2xl font-medium text-foreground">Latihan 10 kata, sekitar 5 menit</h2>
          <p className="text-muted-foreground mt-1">Pilih sumber kata. Formatnya berganti sesuai seberapa kuat kamu mengingat tiap kata.</p>
          <fieldset className="mt-4">
            <legend className="sr-only">Sumber kata</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {options.map((o) => (
                <label key={o.key} className={`flex items-start gap-3 min-h-[64px] rounded-control border px-4 py-3 cursor-pointer ${source === o.key ? "border-foreground border-2 bg-muted/60" : "border-border bg-card"}`}>
                  <input type="radio" name="sumber" value={o.key} checked={source === o.key} onChange={() => setSource(o.key)} className="mt-1 w-5 h-5 accent-[var(--brand-solid)]" />
                  <span>
                    <span className="block font-semibold text-foreground">{o.title}</span>
                    <span className="block text-sm text-muted-foreground leading-snug">{o.note}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          {error && <p role="alert" className="mt-3 text-danger font-semibold">{error}</p>}
          <Button onClick={() => start(source)} loading={phase === "loading"} className="mt-5 w-full sm:w-auto min-h-[48px] px-8">Mulai latihan</Button>
        </FocusCard>

        <section aria-labelledby="format-lab" className="mt-8">
          <h2 id="format-lab" className="font-serif text-xl font-medium text-foreground">Tujuh format</h2>
          <ul className="mt-2 border-t border-rule">
            {LAB_FORMATS.map((f) => (
              <li key={f.key} className="border-b border-rule py-3 px-1">
                <span className="block font-semibold text-foreground">{f.label}</span>
                <span className="block text-sm text-muted-foreground">{f.hint}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    );
  }

  // ---------- Sesi ----------
  if (phase === "session") {
    const step = plan[index];
    const total = plan.reduce((n, s) => n + (s.kind === "pasangkan" ? s.words.length : 1), 0);
    const doneWords = plan.slice(0, index).reduce((n, s) => n + (s.kind === "pasangkan" ? s.words.length : 1), 0);
    const now = step ? (step.kind === "pasangkan" ? step.words.length : 1) : 0;
    return (
      <div>
        <div className="flex items-center justify-between gap-3 mb-3">
          <p className="text-foreground font-semibold nums" aria-live="polite">
            {retry ? "Ulang yang salah: " : ""}Butir {Math.min(doneWords + 1, total)}{now > 1 ? ` sampai ${Math.min(doneWords + now, total)}` : ""} dari {total}
          </p>
          <button type="button" onClick={() => setPhase("setup")} className="min-h-[44px] px-2 text-sm text-muted-foreground hover:text-foreground underline underline-offset-4">
            Berhenti
          </button>
        </div>
        <div className="h-2 rounded-full bg-muted mb-4" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={doneWords} aria-label="Kemajuan sesi">
          <div className="h-2 rounded-full bg-brand-solid transition-[width]" style={{ width: `${total ? (doneWords / total) * 100 : 0}%` }} />
        </div>
        {step && <StepView key={index} step={step} onAnswered={onAnswered} onNext={onNext} isLast={index + 1 >= plan.length} />}
      </div>
    );
  }

  // ---------- Akhir sesi (V6) ----------
  return (
    <div>
      <FocusCard>
        <div className="flex items-center gap-4">
          <Kala pose="merayakan" size={72} />
          <div className="min-w-0">
            <h2 ref={headingRef} tabIndex={-1} className="font-serif text-2xl font-medium text-foreground focus:outline-none">{summaryLine(result)}</h2>
            {srsMsg && <p role="status" className="text-sm text-muted-foreground mt-1">{srsMsg}</p>}
          </div>
        </div>
        <div className="mt-5 flex flex-col sm:flex-row flex-wrap gap-3">
          {result.wrong.length > 0 && <Button onClick={retryWrong} className="min-h-[48px] px-6">Ulang yang salah ({result.wrong.length})</Button>}
          {result.savable.length > 0 && (
            <Button variant="secondary" onClick={saveToKata} loading={saving} disabled={!!saveMsg} className="min-h-[48px] px-6">Simpan ke Kata ({result.savable.length})</Button>
          )}
          <Button variant="ghost" onClick={() => setPhase("setup")} className="min-h-[48px] px-6">Latihan lagi</Button>
        </div>
        {saveMsg && <p role="status" className="mt-3 text-sm text-foreground">{saveMsg}</p>}
      </FocusCard>

      {result.wrong.length > 0 && (
        <section aria-labelledby="kata-salah" className="mt-8">
          <h2 id="kata-salah" className="font-serif text-xl font-medium text-foreground">Kata yang perlu diulang</h2>
          <ul className="mt-2 border-t border-rule">
            {result.wrong.map((w) => (
              <li key={w.key} className="border-b border-rule py-3 px-1">
                <span className="block font-semibold text-foreground">{w.word}</span>
                <span className="block text-foreground">{w.meaning}</span>
                {w.example && <span className="block text-sm text-muted-foreground italic">{w.example}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="mt-6 text-sm text-muted-foreground">
        Mau mengulang dengan kartu jadwal? Buka <Link href="/review" className="font-semibold text-brand-ink">Review</Link>.
      </p>
    </div>
  );
}
