// Petunjuk pertama kali di pembaca (docs/v6/19, T6): "Ketuk kata untuk melihat artinya" sekali per perangkat.

export const TAP_WORD_HINT_KEY = "lll.tap-word-hint.v1";
export const TAP_WORD_HINT_MS = 4500;
export const TAP_WORD_HINT_TEXT = "Ketuk kata untuk melihat artinya";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function tapWordHintSeen(storage: StorageLike | null | undefined): boolean {
  try {
    return storage?.getItem(TAP_WORD_HINT_KEY) === "1";
  } catch {
    return true; // penyimpanan terblokir: jangan menampilkan berulang
  }
}

export function markTapWordHintSeen(storage: StorageLike | null | undefined) {
  try {
    storage?.setItem(TAP_WORD_HINT_KEY, "1");
  } catch {
    /* abaikan */
  }
}

export function resetTapWordHint(storage: StorageLike | null | undefined) {
  try {
    storage?.removeItem(TAP_WORD_HINT_KEY);
  } catch {
    /* abaikan */
  }
}
