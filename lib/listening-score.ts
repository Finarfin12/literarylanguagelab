/** Transcript agreement only; this is not a calibrated listening ability score. */
export function listeningTokens(text: string): string[] {
  return text.normalize("NFKC").toLowerCase().replace(/[’‘]/gu, "'")
    .match(/[\p{L}\p{N}\p{M}]+(?:'[\p{L}\p{N}\p{M}]+)*/gu) ?? [];
}

export function scoreListeningDictation(target: string, answer: string): number | null {
  const expected = listeningTokens(target);
  const actual = listeningTokens(answer);
  if (!expected.length) return null;
  // Length difference alone already consumes the whole possible credit.
  if (Math.abs(expected.length - actual.length) >= expected.length) return 0;
  let previous = Array.from({ length: actual.length + 1 }, (_, i) => i);
  for (let i = 1; i <= expected.length; i++) {
    const current = [i];
    for (let j = 1; j <= actual.length; j++) {
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1,
        previous[j - 1] + (expected[i - 1] === actual[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return Math.min(100, Math.max(0, Math.round(100 * (1 - previous[actual.length] / expected.length))));
}

export function isReportableListeningScore(value: number | null): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100;
}
