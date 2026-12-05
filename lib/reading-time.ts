// Format perkiraan waktu baca untuk header pembaca (O4). Murni, diuji di tests/book-blocks.test.mts.

/** "± 12 menit baca"; mulai 60 menit memakai jam: "± 10 jam 43 menit baca", "± 2 jam baca". Minimal 1 menit. */
export function formatReadingTime(minutes: number): string {
  const total = Math.max(1, Math.round(Number.isFinite(minutes) ? minutes : 0));
  if (total < 60) return `± ${total} menit baca`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m === 0 ? `± ${h} jam baca` : `± ${h} jam ${m} menit baca`;
}
