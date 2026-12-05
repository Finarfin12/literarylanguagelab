"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/**
 * Istilah yang bisa disentuh (K20): kata bergaris putus-putus; penjelasan singkat muncul saat disentuh, diarahkan,
 * atau difokuskan keyboard, dan ditutup dengan Esc atau sentuhan di luar. Dapat diakses: tombol sungguhan,
 * aria-expanded, aria-describedby, popover role="tooltip". Posisi popover dijaga agar tidak keluar layar.
 */
export default function Term({ explanation, children }: { explanation: string; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(0);
  const root = useRef<HTMLSpanElement>(null);
  const pop = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!open || !pop.current) return;
    setShift(0);
    const r = pop.current.getBoundingClientRect();
    const margin = 8;
    if (r.right > window.innerWidth - margin) setShift(window.innerWidth - margin - r.right);
    else if (r.left < margin) setShift(margin - r.left);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointer = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <span ref={root} className="relative inline" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onClick={() => setOpen((o) => !o)}
        onFocus={() => setOpen(true)}
        onBlur={(e) => {
          if (!root.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
        }}
        data-term=""
        className="inline cursor-help rounded-sm border-0 bg-transparent p-0 font-inherit text-inherit underline decoration-brand-solid decoration-dotted decoration-2 underline-offset-4 hover:bg-brand-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-solid"
      >
        {children}
        <sup aria-hidden="true" className="ml-0.5 text-[0.65em] font-sans font-bold text-brand-ink">i</sup>
      </button>
      {open && (
        <span
          ref={pop}
          id={id}
          role="tooltip"
          style={{ transform: `translateX(${shift}px)` }}
          className="absolute left-0 top-full z-30 mt-2 block w-64 max-w-[80vw] rounded-control border border-border bg-popover p-3 font-sans text-sm font-normal not-italic leading-snug text-popover-foreground shadow-lg"
        >
          {explanation}
        </span>
      )}
    </span>
  );
}
