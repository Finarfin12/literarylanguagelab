// Panduan pertama kali di pembaca HP (docs/v6/18, L3): label tombol muncul sekali selama 3 detik, lalu menyusut jadi ikon.
// Status per perangkat di localStorage; bisa diulang dari halaman Bantuan.

export const READER_HINTS_KEY = "lll.reader-hints.v1";
export const READER_HINTS_MS = 3000;
export const MOBILE_MAX_WIDTH = 640;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function readerHintsSeen(storage: StorageLike | null | undefined): boolean {
  try {
    return storage?.getItem(READER_HINTS_KEY) === "1";
  } catch {
    return true; // penyimpanan terblokir: jangan memunculkan panduan berulang kali
  }
}

export function markReaderHintsSeen(storage: StorageLike | null | undefined) {
  try {
    storage?.setItem(READER_HINTS_KEY, "1");
  } catch {
    /* abaikan */
  }
}

export function resetReaderHints(storage: StorageLike | null | undefined) {
  try {
    storage?.removeItem(READER_HINTS_KEY);
  } catch {
    /* abaikan */
  }
}

/** Tampil hanya di HP (lebar < 640 px) dan hanya bila belum pernah ditampilkan di perangkat ini. */
export function shouldShowReaderHints(storage: StorageLike | null | undefined, viewportWidth: number): boolean {
  return viewportWidth < MOBILE_MAX_WIDTH && !readerHintsSeen(storage);
}
