// Pembeda ketukan vs gulir/tekan lama dan elemen interaktif (docs/v6/19, T2). Murni, diuji unit.

export const TAP_MAX_MOVE_PX = 10;
export const TAP_MAX_MS = 500;
export const SELECTION_DEBOUNCE_MS = 400;

export interface PointerSample {
  x: number;
  y: number;
  t: number;
}

/** Ketukan = bergerak ≤ 10 px dan ≤ 500 ms antara pointerdown dan pointerup. */
export function isTap(down: PointerSample | null | undefined, up: PointerSample): boolean {
  if (!down) return false;
  return Math.hypot(up.x - down.x, up.y - down.y) <= TAP_MAX_MOVE_PX && up.t - down.t <= TAP_MAX_MS && up.t >= down.t;
}

/** Elemen yang punya aksi sendiri: ketukan di dalamnya tidak boleh memicu arti kata. */
export const INTERACTIVE_SELECTOR = 'a,button,input,textarea,select,summary,label,[role="button"],[role="link"],[role="tab"],[contenteditable="true"],[data-no-lookup]';

export function isInteractiveTarget(el: Element | null | undefined): boolean {
  return !!el && typeof el.closest === "function" && el.closest(INTERACTIVE_SELECTOR) !== null;
}
