import { MAX_SYNTAX_INPUT } from "./syntax-contract.ts";

export const SENTENCES_PER_CHUNK = 2;
const ABBREVIATIONS = new Set(["mr", "mrs", "ms", "dr", "prof", "sr", "jr", "st", "vs", "e.g", "i.e", "etc"]);

/** Exact source slices, including whitespace. Never cut a sentence into word quotas. */
export function splitSentences(text: string): string[] {
  if (!text) return [];
  const out: string[] = [];
  const boundary = /[.!?]+["'”’)\]]*\s+(?=["'“‘(\[]?[\p{L}\p{N}])/gu;
  let start = 0;
  for (const m of text.matchAll(boundary)) {
    // Keep a closing quotation with its reporting clause ("Go!" she said.).
    if (/["”’]/u.test(m[0]) && /^(?:he|she|they|we|i|said|asked|cried|replied)\b/.test(text.slice(m.index + m[0].length))) continue;
    if (m[0].startsWith(".") && !m[0].startsWith("..")) {
      const token = text.slice(0, m.index).match(/[A-Za-z.]+$/)?.[0] ?? "";
      if (ABBREVIATIONS.has(token.toLowerCase()) || /^[A-Z]$/.test(token) || /^(?:[A-Za-z]\.)+[A-Za-z]$/.test(token)) continue;
    }
    if (!/[\p{L}\p{N}]/u.test(text.slice(start, m.index))) continue;
    const end = m.index + m[0].length;
    out.push(text.slice(start, end)); start = end;
  }
  if (start < text.length) out.push(text.slice(start));
  return out;
}
export interface SyntaxSlice { start: number; end: number; text: string; unsupported: boolean }
export function segmentSyntax(text: string, perChunk = SENTENCES_PER_CHUNK, maxChars = MAX_SYNTAX_INPUT): SyntaxSlice[] {
  const slices: SyntaxSlice[] = [];
  let current = "", count = 0, offset = 0;
  const push = () => {
    if (!current) return;
    slices.push({ start: offset, end: offset + current.length, text: current, unsupported: current.length > maxChars });
    offset += current.length; current = ""; count = 0;
  };
  for (const sentence of splitSentences(text)) {
    if (current && (count >= perChunk || current.length + sentence.length > maxChars)) push();
    current += sentence; count++;
    if (current.length > maxChars) push();
  }
  push(); return slices;
}
export function chunkText(text: string, perChunk = SENTENCES_PER_CHUNK, maxChars = MAX_SYNTAX_INPUT): string[] {
  return segmentSyntax(text, perChunk, maxChars).map(s => s.text);
}
