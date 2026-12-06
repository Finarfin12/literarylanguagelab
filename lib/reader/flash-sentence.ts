// Menyorot satu kalimat di dalam blok setelah lompat dari "Kutipan di buku ini" (docs/v6/26 butir 2).
// Memakai CSS Custom Highlight API bila ada; selalu memberi penanda data-quote-flash pada blok sebagai cadangan.

export function findTextRange(root: Node, start: number, end: number): Range | null {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let pos = 0;
  let startNode: Text | null = null;
  let startOffset = 0;
  const range = document.createRange();
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const len = (node as Text).data.length;
    if (!startNode && start < pos + len) {
      startNode = node as Text;
      startOffset = start - pos;
    }
    if (startNode && end <= pos + len) {
      range.setStart(startNode, startOffset);
      range.setEnd(node as Text, end - pos);
      return range;
    }
    pos += len;
  }
  return null;
}

const norm = (t: string) => t.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');

export function flashSentence(blockIndex: number, sentence: string, durationMs = 3500): void {
  const el = document.getElementById(`block-${blockIndex}`);
  if (!el) return;
  el.setAttribute("data-quote-flash", "true");
  const highlights = (CSS as unknown as { highlights?: Map<string, unknown> }).highlights;
  const HighlightCtor = (window as unknown as { Highlight?: new (...r: Range[]) => unknown }).Highlight;
  const full = norm(el.textContent ?? "");
  const idx = full.indexOf(norm(sentence));
  const range = idx >= 0 ? findTextRange(el, idx, idx + sentence.length) : null;
  if (highlights && HighlightCtor && range) highlights.set("quote-hit", new HighlightCtor(range));
  window.setTimeout(() => {
    el.removeAttribute("data-quote-flash");
    highlights?.delete("quote-hit");
  }, durationMs);
}
