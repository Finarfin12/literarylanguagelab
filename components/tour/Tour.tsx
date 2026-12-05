"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Kala from "@/components/illustrations/Kala";
import { TOUR_REPLAY_PARAM, isTourStartPath, resolveSteps, type ResolvedStep, type TourStatus } from "@/lib/tour";
import { saveTourStatus } from "@/app/(dashboard)/belajar/tour-actions";

const LOCAL_KEY = "lll_tour_v6";
const PAD = 6;

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** Elemen pertama bernama data-tour yang benar-benar terlihat (HP dan desktop punya elemen berbeda). */
function visibleTarget(name: string): HTMLElement | null {
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`))) {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none") return el;
  }
  return null;
}

/**
 * Tutorial awal (K26-K28): sorotan pada elemen nyata dipandu Kala. Berhenti pada tombol Lewati/Selesai atau Esc, status
 * tersimpan per akun (server action), dan bisa diulang lewat /belajar?tur=1 (Bantuan). Langkah yang targetnya tidak ada dilewati.
 * Aksesibel: dialog dengan fokus terkunci di gelembung, teks langkah di aria-live, gelembung tidak menutup elemen yang disorot.
 */
export default function Tour({ eligible }: { eligible: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const uid = useId();
  const [steps, setSteps] = useState<ResolvedStep[] | null>(null);
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [vp, setVp] = useState({ w: 0, h: 0 });
  const startedRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);

  const active = steps !== null && steps.length > 0 && isTourStartPath(pathname);
  const step = active ? steps[Math.min(i, steps.length - 1)] : null;

  const finish = useCallback(
    async (status: TourStatus) => {
      setSteps(null);
      setBox(null);
      try {
        localStorage.setItem(LOCAL_KEY, status);
      } catch {
        // penyimpanan diblokir: status akun tetap disimpan di server
      }
      if (new URLSearchParams(window.location.search).get(TOUR_REPLAY_PARAM)) router.replace(pathname);
      await saveTourStatus(status);
    },
    [router, pathname],
  );

  // Mulai: tunggu halaman selesai dirender, lalu pilih langkah yang targetnya ada
  useEffect(() => {
    if (!isTourStartPath(pathname) || startedRef.current) return;
    const replay = new URLSearchParams(window.location.search).get(TOUR_REPLAY_PARAM) === "1";
    let finishedHere = false;
    try {
      finishedHere = localStorage.getItem(LOCAL_KEY) !== null;
    } catch {
      // penyimpanan diblokir: abaikan
    }
    if (!replay && (!eligible || finishedHere)) return;
    const timer = setTimeout(() => {
      const resolved = resolveSteps((name) => !!visibleTarget(name));
      if (resolved.length === 0) return;
      startedRef.current = true;
      setI(0);
      setSteps(resolved);
    }, 700);
    return () => clearTimeout(timer);
  }, [pathname, eligible]);

  // Letak sorotan: ikuti elemen saat digulir atau layar berubah ukuran
  useEffect(() => {
    if (!step) return;
    const el = visibleTarget(step.target);
    if (!el) {
      const skip = setTimeout(() => setI((n) => n + 1), 0);
      return () => clearTimeout(skip);
    }
    const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        setBox({ top: r.top, left: r.left, width: r.width, height: r.height });
        setVp({ w: window.innerWidth, h: window.innerHeight });
      });
    };
    update();
    const settle = setTimeout(update, 450); // setelah gulir halus selesai
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      clearTimeout(settle);
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [step]);

  // Fokus pindah ke tombol utama gelembung di tiap langkah
  useEffect(() => {
    if (step && box) primaryRef.current?.focus({ preventScroll: true });
  }, [step, box]);

  // Setelah langkah terakhir terlewati karena targetnya hilang
  useEffect(() => {
    if (steps && i >= steps.length) {
      const t = setTimeout(() => finish("done"), 0);
      return () => clearTimeout(t);
    }
  }, [i, steps, finish]);

  const next = () => {
    if (!steps) return;
    if (i >= steps.length - 1) void finish("done");
    else setI(i + 1);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      void finish("skipped");
    } else if (e.key === "Tab") {
      const buttons = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>("button") ?? []);
      if (buttons.length === 0) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  if (!active || !step || !box) return null;

  const width = Math.min(340, vp.w - 24);
  const left = Math.max(12, Math.min(box.left + box.width / 2 - width / 2, vp.w - width - 12));
  // Gelembung di sisi layar yang lebih lega supaya tidak menutup elemen yang disorot
  const below = box.top + box.height / 2 < vp.h / 2;
  const pos: React.CSSProperties = below
    ? { top: Math.min(box.top + box.height + PAD + 12, vp.h - 150), left, width }
    : { bottom: Math.max(12, vp.h - box.top + PAD + 12), left, width };
  const last = i >= steps!.length - 1;

  return (
    <div data-tour-root="">
      <div className="fixed inset-0 z-[79]" aria-hidden="true" />
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          top: box.top - PAD,
          left: box.left - PAD,
          width: box.width + PAD * 2,
          height: box.height + PAD * 2,
          borderRadius: 14,
          boxShadow: "0 0 0 9999px rgba(10, 14, 12, 0.62)",
          pointerEvents: "none",
          zIndex: 80,
        }}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-judul`}
        aria-describedby={`${uid}-teks`}
        onKeyDown={onKeyDown}
        style={pos}
        className="fixed z-[81] rounded-card border border-border bg-card p-4 text-foreground shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <Kala pose="menyapa" size={56} />
          <div className="min-w-0 flex-1">
            <p id={`${uid}-judul`} className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground nums">
              Kala · Langkah {i + 1} dari {steps!.length}
            </p>
            <p id={`${uid}-teks`} aria-live="polite" className="mt-1 text-base leading-snug">
              {step.text}
            </p>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => void finish("skipped")}
            className="min-h-[44px] px-4 rounded-control border border-border bg-card text-sm font-semibold text-foreground hover:bg-muted"
          >
            Lewati
          </button>
          <button
            ref={primaryRef}
            type="button"
            onClick={next}
            className="min-h-[44px] px-5 rounded-control bg-brand-solid text-sm font-semibold text-on-brand hover:bg-brand-hover"
          >
            {last ? "Selesai" : "Berikutnya"}
          </button>
        </div>
      </div>
    </div>
  );
}
