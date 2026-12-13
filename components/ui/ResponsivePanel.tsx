"use client";

// Panel yang tampil sebagai panel samping di layar ≥ lg (1024px) dan sebagai
// bottom sheet di layar lebih kecil. Dipakai oleh sidebar reader (Word Lookup,
// Sentence Analysis, Bookmark) agar semua fitur nyaman dipakai dari HP.

import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";

export default function ResponsivePanel({
  open,
  onClose,
  label,
  width = "400px",
  desktop = "fixed",
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** Nama panel untuk pembaca layar */
  label: string;
  /** Lebar panel di layar ≥ lg */
  width?: string;
  /** "absolute" jika panel menempel di dalam kontainer reader yang relative */
  desktop?: "fixed" | "absolute";
  children: React.ReactNode;
}) {
  // Bottom sheet di HP: bisa dibesarkan ke layar penuh (tombol di pegangan atau geser ke atas) dan ditutup
  // dengan geser ke bawah atau Esc/ketuk latar. Pegangan memakai pointer events agar jalan di layar sentuh dan mouse.
  const [expanded, setExpanded] = useState(false);
  const [dragY, setDragY] = useState(0);
  const dragStart = useRef<number | null>(null);
  // Klik "hantu": di layar sentuh, ketukan yang membuka panel disusul klik sintetis di titik yang sama, yang kini jatuh di latar gelap
  // dan menutup panel seketika. Latar baru menerima ketukan 400 ms setelah panel terbuka.
  const [backdropArmed, setBackdropArmed] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);
  if (prevOpen !== open) {
    // Reset keadaan saat panel dibuka/ditutup (pola "adjust state during render", tanpa setState di effect)
    setPrevOpen(open);
    setExpanded(false);
    setDragY(0);
    setBackdropArmed(false);
  }
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => setBackdropArmed(true), 400);
    return () => clearTimeout(t);
  }, [open]);
  const onHandleDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    dragStart.current = e.clientY;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onHandleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragStart.current === null) return;
    setDragY(Math.max(0, e.clientY - dragStart.current));
  };
  const onHandleUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const start = dragStart.current;
    dragStart.current = null;
    if (start === null) return;
    const dy = e.clientY - start;
    setDragY(0);
    if (dy > 90) {
      if (expanded) setExpanded(false);
      else onClose();
    } else if (dy < -50) setExpanded(true);
    else if (Math.abs(dy) < 8) setExpanded((v) => !v);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // A translated, closed aside still extends scrollable overflow and retains
  // focusable controls. Unmount its DOM while retaining the component's state.
  if (!open) return null;

  const desktopPosition = desktop === "absolute" ? "lg:absolute" : "lg:fixed";

  return (
    <>
      {/* Latar gelap hanya di mobile; ketuk untuk menutup */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`lg:hidden fixed inset-0 z-[60] bg-black/40 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0 pointer-events-none"} ${open && !backdropArmed ? "pointer-events-none" : ""}`}
      />
      <aside
        role="dialog"
        aria-label={label}
        aria-hidden={!open}
        data-expanded={expanded}
        style={{ "--panel-w": width, ...(dragY > 0 ? { transform: `translateY(${dragY}px)`, transition: "none" } : {}) } as React.CSSProperties}
        className={`fixed inset-x-0 bottom-0 ${expanded ? "h-[100dvh] rounded-t-none pt-[env(safe-area-inset-top)]" : "h-[85dvh] rounded-t-[20px]"} border-t z-[70]
          ${desktopPosition} lg:inset-auto lg:top-0 lg:right-0 lg:bottom-auto lg:h-full lg:w-[var(--panel-w)] lg:rounded-none lg:border-t-0 lg:border-l lg:z-50
          bg-background border-border flex flex-col overflow-hidden
          ${open ? "shadow-[0_-8px_32px_rgba(31,36,32,0.18)] lg:shadow-[-8px_0_32px_rgba(31,36,32,0.14)]" : ""}
          transform transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]
          ${open ? "translate-y-0 lg:translate-x-0" : "translate-y-full lg:translate-y-0 lg:translate-x-full"}`}
      >
        {/* Pegangan bottom sheet */}
        <button
          type="button"
          onPointerDown={onHandleDown}
          onPointerMove={onHandleMove}
          onPointerUp={onHandleUp}
          onPointerCancel={() => {
            dragStart.current = null;
            setDragY(0);
          }}
          aria-label={expanded ? "Perkecil panel" : "Perbesar panel"}
          style={{ touchAction: "none" }}
          className="lg:hidden relative flex justify-center items-center min-h-11 w-full shrink-0 cursor-grab active:cursor-grabbing"
        >
          <span className="w-10 h-1.5 rounded-full bg-muted-foreground/30" />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true">
            {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </span>
        </button>
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">{open && children}</div>
      </aside>
    </>
  );
}
