// Pembaruan jadwal ulang satu kata (SM-2 + pengubah kesalahan). Dipakai /api/review (Review) dan /api/vocab-lab (Vocab Lab)
// supaya hanya ada satu algoritma SRS. Murni, tanpa akses database. Perilakunya sama dengan versi lama di /api/review.
import { calculateSM2 } from "./spaced-repetition.ts";

export interface ReviewState {
  lastInterval?: number | null;
  lastRepetition?: number | null;
  lastEaseFactor?: number | null;
  errorModifier?: number | null;
  consecutiveCorrect?: number | null;
}

export interface ReviewUpdate {
  mastery_level: number;
  interval: number;
  repetition_count: number;
  efactor: number;
  error_modifier: number;
  consecutive_correct: number;
  /** Hari sampai ulasan berikutnya (sama dengan interval). */
  nextInDays: number;
}

/** quality 0-5 (SM-2). 4 ke atas dihitung benar berurutan; tiga kali berturut-turut mengembalikan pengubah ke 1,0. */
export function computeReviewUpdate(quality: number, state: ReviewState = {}): ReviewUpdate {
  let errorModifier = state.errorModifier ?? 1.0;
  let consecutiveCorrect = state.consecutiveCorrect ?? 0;
  if (quality >= 4) {
    consecutiveCorrect += 1;
    if (consecutiveCorrect >= 3) errorModifier = 1.0;
  } else {
    consecutiveCorrect = 0;
  }
  const sm2 = calculateSM2(quality, state.lastInterval || 0, state.lastRepetition || 0, state.lastEaseFactor || 2.5);
  const interval = Math.max(1, Math.round(sm2.interval * errorModifier));
  return {
    mastery_level: Math.min(5, sm2.repetition),
    interval,
    repetition_count: sm2.repetition,
    efactor: sm2.easeFactor,
    error_modifier: errorModifier,
    consecutive_correct: consecutiveCorrect,
    nextInDays: interval,
  };
}

export function nextReviewDate(from: Date, nextInDays: number): Date {
  const d = new Date(from.getTime());
  d.setDate(d.getDate() + nextInDays);
  return d;
}
