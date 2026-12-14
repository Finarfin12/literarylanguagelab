import type { SelectedWord, Span } from "./contracts.ts";

export function graphemeBoundaries(source: string): Set<number> {
  const boundaries = new Set<number>([0, source.length]);
  for (const item of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(source)) boundaries.add(item.index);
  return boundaries;
}
export function validSpan(source: string, span: Span, boundaries = graphemeBoundaries(source)): boolean {
  return Number.isInteger(span.start) && Number.isInteger(span.end) && span.start >= 0 && span.end > span.start && span.end <= source.length && boundaries.has(span.start) && boundaries.has(span.end);
}
/** Let the book's sentence toolbar remain reachable instead of opening a second sheet. */
export function prefersSentenceToolbar(text: string): boolean {
  return text.trim().split(/\s+/u).length > 1 && /[.!?…]["'”’)]?\s*$/u.test(text);
}
/** Offsets come from the DOM Range, never from the first matching word. */
export function sentenceAtSelection(source: string, selected: SelectedWord): { source: string; selected: SelectedWord } | null {
  if (!validSpan(source, selected) || source.slice(selected.start, selected.end) !== selected.surface) return null;
  for (const part of new Intl.Segmenter(undefined, { granularity: "sentence" }).segment(source)) {
    if (selected.start >= part.index && selected.end <= part.index + part.segment.length) {
      return { source: part.segment, selected: { surface: selected.surface, start: selected.start - part.index, end: selected.end - part.index } };
    }
  }
  return null;
}
