// Lapisan DOM untuk "ketuk kata": titik layar → kata + Range-nya (docs/v6/19). Tanpa pembungkus <span> (T7).
import { wordAtOffset } from "./word-at-point";

interface CaretPositionLike {
  offsetNode: Node;
  offset: number;
}
type DocWithCaret = Document & {
  caretPositionFromPoint?: (x: number, y: number) => CaretPositionLike | null;
  caretRangeFromPoint?: (x: number, y: number) => Range | null;
};

/** Titik karet terdekat dari (x, y): caretPositionFromPoint (standar), cadangan caretRangeFromPoint (WebKit/Chrome lama). */
export function caretAtPoint(doc: Document, x: number, y: number): { node: Node; offset: number } | null {
  const d = doc as DocWithCaret;
  if (typeof d.caretPositionFromPoint === "function") {
    const p = d.caretPositionFromPoint(x, y);
    if (p) return { node: p.offsetNode, offset: p.offset };
  }
  if (typeof d.caretRangeFromPoint === "function") {
    const r = d.caretRangeFromPoint(x, y);
    if (r) return { node: r.startContainer, offset: r.startOffset };
  }
  return null;
}

export interface TappedWord {
  word: string;
  range: Range;
  /** Elemen blok bacaan ([data-block-idx]) yang memuat kata, untuk kalimat konteks dan posisi. */
  block: Element | null;
}

const HIT_SLACK_PX = 6;

/** Kata di bawah titik (x, y) di dalam `root`; null bila titik di luar teks atau di spasi. */
export function wordAtClientPoint(doc: Document, root: Element, x: number, y: number): TappedWord | null {
  const caret = caretAtPoint(doc, x, y);
  if (!caret || caret.node.nodeType !== Node.TEXT_NODE || !root.contains(caret.node)) return null;
  const text = (caret.node as Text).data;
  const hit = wordAtOffset(text, caret.offset);
  if (!hit) return null;
  const range = doc.createRange();
  range.setStart(caret.node, hit.start);
  range.setEnd(caret.node, hit.end);
  // Pastikan titik benar-benar di atas kata (bukan di spasi/tepi baris): cek kotak teks kata dengan toleransi kecil.
  const onWord = Array.from(range.getClientRects()).some(
    (r) => x >= r.left - HIT_SLACK_PX && x <= r.right + HIT_SLACK_PX && y >= r.top - HIT_SLACK_PX && y <= r.bottom + HIT_SLACK_PX
  );
  if (!onWord) return null;
  const parent = caret.node.parentElement;
  return { word: hit.word, range, block: parent ? parent.closest("[data-block-idx]") : null };
}
