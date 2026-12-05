"use client";

// Kartu Word of the Day: kata ringkas dari GET /api/wotd?ringkas=1 (tanpa AI) + tombol "Pelajari" yang memuat mini-lesson, kolokasi,
// kuis 1 soal, dan simpan kata untuk kata yang SAMA (/api/wotd?word=). Satu sumber untuk kartu dan panel. Hasil di-cache di
// localStorage `wotd:<tanggal>:<pengguna>` agar AI tidak dipanggil dua kali sehari. Cadangan konsisten bila API gagal.
// Dipakai di Sidebar (desktop) dan Beranda (HP & desktop).

import { Button } from "@/components/ui/primitives";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, GraduationCap, Loader2, X, XCircle, BookmarkPlus } from "lucide-react";
import ResponsivePanel from "@/components/ui/ResponsivePanel";
import Markdown from "@/components/ui/Markdown";
import { createClient } from "@/utils/supabase/client";
import { fallbackBrief, type WotdBrief, type WotdLesson } from "@/lib/wotd";

interface WotdCache {
  brief: WotdBrief;
  lesson?: WotdLesson;
}

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function readCache(key: string): WotdCache | null {
  try {
    const raw = localStorage.getItem(`wotd:${key}`);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<WotdCache> & { word?: string };
    // Format lama (hanya pelajaran) tidak membawa kata ringkas: abaikan
    return v.brief && typeof v.brief.word === "string" ? (v as WotdCache) : null;
  } catch {
    return null;
  }
}

function writeCache(key: string, value: WotdCache) {
  try {
    // hanya simpan satu hari dan satu pengguna: buang kunci lain
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith("wotd:") && k !== `wotd:${key}`) localStorage.removeItem(k);
    }
    localStorage.setItem(`wotd:${key}`, JSON.stringify(value));
  } catch {
    // localStorage bisa diblokir: pelajaran tetap tampil, hanya tidak di-cache
  }
}

export default function WotdCard({ className = "" }: { className?: string }) {
  const [brief, setBrief] = useState<WotdBrief | null>(null);
  const [cacheKey, setCacheKey] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [lesson, setLesson] = useState<WotdLesson | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [picked, setPicked] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  // Kata ringkas dimuat sekali per hari per pengguna (cache localStorage). API gagal: cadangan yang sama untuk kartu dan panel.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const date = todayKey();
      let uid = "anon";
      try {
        const { data } = await createClient().auth.getSession();
        uid = data.session?.user.id ?? "anon";
      } catch {
        // tanpa sesi terbaca: kunci anon
      }
      const key = `${date}:${uid}`;
      if (cancelled) return;
      setCacheKey(key);
      const cached = readCache(key);
      if (cached) {
        setBrief(cached.brief);
        if (cached.lesson) setLesson(cached.lesson);
        return;
      }
      try {
        const res = await fetch("/api/wotd?ringkas=1");
        const d = await res.json();
        if (!res.ok || typeof d.word !== "string") throw new Error("ringkas gagal");
        const b: WotdBrief = { word: d.word, meaning: d.meaning_id ?? "", level: d.level ?? null, source: d.source ?? "baru", context: null };
        if (cancelled) return;
        setBrief(b);
        writeCache(key, { brief: b });
      } catch {
        if (!cancelled) setBrief(fallbackBrief(uid, date));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const load = async () => {
    if (!brief) return;
    if (lesson) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/wotd?word=${encodeURIComponent(brief.word)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : "Gagal memuat pelajaran.");
      if (cacheKey) writeCache(cacheKey, { brief, lesson: data as WotdLesson });
      setLesson(data as WotdLesson);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat pelajaran.");
    } finally {
      setLoading(false);
    }
  };

  const openPanel = () => {
    setOpen(true);
    if (!lesson && !loading) void load();
  };

  const saveWord = async () => {
    if (!lesson || saving || saved) return;
    setSaving(true);
    try {
      const res = await fetch("/api/vocabulary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word: lesson.word, definition: lesson.lesson.slice(0, 300), contextSource: "Word of the Day" }),
      });
      if (res.ok) setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  if (!brief) return null;

  return (
    <>
      <div className={`bg-card border border-border p-4 rounded-card ${className}`}>
        <p className="text-xs font-semibold text-muted-foreground mb-1">Kata hari ini</p>
        <p className="text-lg font-serif font-medium text-foreground">{brief.word}</p>
        <p className="text-sm text-muted-foreground mt-1">{brief.meaning}</p>
        <Button type="button" variant="secondary" onClick={openPanel} className="mt-3 w-full">
          <GraduationCap className="w-4 h-4" aria-hidden="true" /> Pelajari
        </Button>
      </div>

      {createPortal(
        <ResponsivePanel open={open} onClose={() => setOpen(false)} label="Kata hari ini: pelajari" width="420px">
          <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
            <div>
              <p className="text-xs font-semibold text-muted-foreground">Kata hari ini</p>
              <h2 className="font-serif text-xl font-medium text-foreground">{brief.word}</h2>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Tutup" className="w-11 h-11 flex items-center justify-center rounded-full text-muted-foreground hover:bg-muted">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {loading && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" /> Menyiapkan pelajaran...
              </div>
            )}
            {error && (
              <div role="alert" className="rounded-card border border-danger/30 bg-danger-tint p-4 text-sm text-danger">
                {error}
                <button type="button" onClick={() => void load()} className="block mt-2 underline font-semibold min-h-[44px]">
                  Coba lagi
                </button>
              </div>
            )}
            {lesson && (
              <>
                <div className="text-sm text-foreground leading-relaxed">
                  <Markdown>{lesson.lesson}</Markdown>
                </div>
                {lesson.collocations.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground mb-2">Kolokasi</p>
                    <div className="flex flex-wrap gap-2">
                      {lesson.collocations.map((c) => (
                        <span key={c} className="px-3 py-1.5 rounded-full bg-muted text-sm text-foreground">
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                <div className="rounded-card border border-border p-4">
                  <p className="text-xs font-semibold text-muted-foreground mb-2">Kuis singkat</p>
                  <p className="font-serif text-base font-medium text-foreground mb-3">{lesson.quiz.question}</p>
                  <div className="space-y-2">
                    {lesson.quiz.options.map((opt, i) => {
                      const answered = picked !== null;
                      const correct = i === lesson.quiz.answer;
                      const isPicked = picked === i;
                      return (
                        <button
                          key={i}
                          type="button"
                          disabled={answered}
                          onClick={() => setPicked(i)}
                          className={`w-full min-h-[48px] px-4 py-2 rounded-control border text-left text-sm flex items-center gap-2 transition-colors ${
                            answered && correct
                              ? "border-brand-solid bg-brand-tint text-brand-ink"
                              : answered && isPicked
                                ? "border-danger/40 bg-danger-tint text-danger"
                                : "border-border bg-card hover:bg-muted text-foreground"
                          }`}
                        >
                          <span className="flex-1">{opt}</span>
                          {answered && correct && <Check className="w-4 h-4 shrink-0" aria-label="Jawaban benar" />}
                          {answered && isPicked && !correct && <XCircle className="w-4 h-4 shrink-0" aria-label="Jawaban salah" />}
                        </button>
                      );
                    })}
                  </div>
                  {picked !== null && (
                    <p className="mt-3 text-sm text-muted-foreground" aria-live="polite">
                      {picked === lesson.quiz.answer ? "Benar! Kata ini sudah kamu kuasai." : `Belum tepat. Jawaban yang benar: ${lesson.quiz.options[lesson.quiz.answer]}.`}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>

          {lesson && (
            <div className="p-4 border-t border-border shrink-0">
              <button
                type="button"
                onClick={saveWord}
                disabled={saving || saved}
                className="w-full min-h-[48px] rounded-control bg-brand-solid text-on-brand font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {saved ? <Check className="w-4 h-4" /> : saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookmarkPlus className="w-4 h-4" />}
                {saved ? "Tersimpan di Vocabulary Bank" : "Simpan kata"}
              </button>
            </div>
          )}
        </ResponsivePanel>,
        document.body
      )}
    </>
  );
}
