// Logika murni keterangan tombol (Tip) tanpa React/DOM, supaya bisa diuji unit. Komponen: components/ui/Tip.tsx.
// Aturan (docs/v6/18, L1):
//  - mouse/pena: keterangan tampil saat hover; fokus papan ketik (focus-visible) juga menampilkannya;
//  - layar sentuh: TEKAN LAMA 450 ms menampilkan keterangan, hilang setelah 1,5 dtk atau saat menyentuh tempat lain;
//  - ketukan biasa (< 450 ms) tidak menunda aksi dan tidak membuka keterangan; bergeser > 10 px membatalkan tekan lama;
//  - klik yang datang sesudah tekan lama ditelan (aksi tombol tidak jalan).

export const LONG_PRESS_MS = 450;
export const MOVE_TOLERANCE_PX = 10;
export const AUTO_CLOSE_MS = 1500;

export interface TipTimers {
  set: (fn: () => void, ms: number) => unknown;
  clear: (handle: unknown) => void;
}

const realTimers: TipTimers = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

export function createTipController(opts: { onChange: (open: boolean) => void; timers?: TipTimers }) {
  const timers = opts.timers ?? realTimers;
  let open = false;
  let hover = false;
  let focus = false;
  let touchOpen = false;
  let pressTimer: unknown = null;
  let autoTimer: unknown = null;
  let start: { x: number; y: number } | null = null;
  let longPressed = false;

  const sync = () => {
    const next = hover || focus || touchOpen;
    if (next !== open) {
      open = next;
      opts.onChange(open);
    }
  };
  const cancelPress = () => {
    if (pressTimer !== null) timers.clear(pressTimer);
    pressTimer = null;
    start = null;
  };
  const cancelAuto = () => {
    if (autoTimer !== null) timers.clear(autoTimer);
    autoTimer = null;
  };

  return {
    get open() {
      return open;
    },
    pointerDown(kind: string, x: number, y: number) {
      longPressed = false;
      if (kind !== "touch") return;
      cancelPress();
      start = { x, y };
      pressTimer = timers.set(() => {
        pressTimer = null;
        longPressed = true;
        touchOpen = true;
        sync();
        cancelAuto();
        autoTimer = timers.set(() => {
          autoTimer = null;
          touchOpen = false;
          sync();
        }, AUTO_CLOSE_MS);
      }, LONG_PRESS_MS);
    },
    pointerMove(x: number, y: number) {
      if (pressTimer === null || !start) return;
      if (Math.hypot(x - start.x, y - start.y) > MOVE_TOLERANCE_PX) cancelPress();
    },
    pointerUp() {
      cancelPress();
    },
    pointerCancel() {
      cancelPress();
    },
    pointerEnter(kind: string) {
      if (kind === "touch") return; // sentuhan menghasilkan "hover" palsu; abaikan
      hover = true;
      sync();
    },
    pointerLeave(kind: string) {
      if (kind === "touch") return;
      hover = false;
      sync();
    },
    focus(visible: boolean) {
      if (!visible) return;
      focus = true;
      sync();
    },
    blur() {
      focus = false;
      sync();
    },
    /** Esc atau sentuhan di luar: tutup semuanya. */
    dismiss() {
      cancelPress();
      cancelAuto();
      hover = false;
      focus = false;
      touchOpen = false;
      sync();
    },
    /** true = klik boleh menjalankan aksi; false = klik ini sisa tekan lama dan harus ditelan. */
    consumeClick(): boolean {
      if (longPressed) {
        longPressed = false;
        return false;
      }
      return true;
    },
    dispose() {
      cancelPress();
      cancelAuto();
    },
  };
}
