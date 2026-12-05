// Pemecah teks buku menjadi blok (judul bab, paragraf, puisi). Murni, dipakai route /api/gutenberg/text dan diuji
// di tests/book-blocks.test.mts. Dipindah dari route tanpa mengubah perilaku.
const romanNumeralPattern = /^[IVXLCDM]+\.?$/i;
const chapterHeadingPattern =
  /^(chapter|book|part)\s+([ivxlcdm]+|\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b/i;

export type BookBlock = {
  type: "heading" | "paragraph" | "verse";
  text: string;
};

function stripProjectGutenbergWrapper(text: string) {
  const normalized = text.replace(/\r\n?/g, "\n");
  const startMatch = normalized.match(/\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[\s\S]*?\*\*\*/i);
  const withoutHeader = startMatch
    ? normalized.slice((startMatch.index || 0) + startMatch[0].length)
    : normalized;
  const endMatch = withoutHeader.match(/\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[\s\S]*?\*\*\*/i);

  return (endMatch ? withoutHeader.slice(0, endMatch.index) : withoutHeader).trim();
}

function isChapterHeading(line: string) {
  const cleaned = line.trim();
  return romanNumeralPattern.test(cleaned) || chapterHeadingPattern.test(cleaned);
}

function trimFrontMatter(text: string) {
  const lines = text.split("\n");
  const nonEmptyIndexes = lines
    .map((line, index) => ({ line: line.trim(), index }))
    .filter(({ line }) => line.length > 0);

  const firstChapter = nonEmptyIndexes.find(({ line }, position) => {
    const previous = nonEmptyIndexes[position - 1]?.line.toLowerCase() || "";
    const next = nonEmptyIndexes[position + 1]?.line || "";

    return (
      isChapterHeading(line) &&
      !previous.includes("table of contents") &&
      !romanNumeralPattern.test(previous.trim()) &&
      !romanNumeralPattern.test(next.trim())
    );
  });

  return firstChapter ? lines.slice(firstChapter.index).join("\n").trim() : text;
}

function getBlockType(block: string): BookBlock["type"] {
  const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
  const joined = lines.join(" ");
  const averageLineLength =
    lines.reduce((total, line) => total + line.length, 0) / Math.max(lines.length, 1);

  if (lines.length === 1 && isChapterHeading(joined)) {
    return "heading";
  }

  if (lines.length > 1 && averageLineLength < 54) {
    return "verse";
  }

  return "paragraph";
}

export function buildReadableBlocks(text: string): BookBlock[] {
  const readableText = trimFrontMatter(stripProjectGutenbergWrapper(text));

  return readableText
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const type = getBlockType(block);
      const cleanText =
        type === "paragraph"
          ? block.split("\n").map((line) => line.trim()).join(" ")
          : block.split("\n").map((line) => line.trim()).join("\n");

      return { type, text: cleanText };
    });
}


/** Judul/penulis yang tidak berguna (placeholder atau sisa cache lama yang tersimpan salah). */
export const PLACEHOLDER_META = ["Unknown", "Unknown Title", "Unknown Author", "Loading...", "Project Gutenberg"];
export function isPlaceholderMeta(v?: string | null): boolean {
  return !v || !v.trim() || PLACEHOLDER_META.includes(v.trim());
}

/**
 * Judul dan penulis dari header teks Project Gutenberg ("Title:" dan "Author:", sebelum baris START). Dipakai sebagai cadangan
 * bila Gutendex tidak menjawab. Judul bisa berlanjut ke baris berikutnya yang menjorok. Mengembalikan null bila tidak ada.
 */
export function parseGutenbergHeader(text: string): { title: string | null; author: string | null } {
  const startIdx = text.search(/\*\*\* ?START OF/i);
  const head = text
    .slice(0, startIdx > 0 ? startIdx : 8000)
    .replace(/\r\n?/g, "\n")
    .slice(0, 8000);
  const lines = head.split("\n");
  const field = (name: string): string | null => {
    const prefix = `${name.toLowerCase()}:`;
    const i = lines.findIndex((l) => l.toLowerCase().startsWith(prefix) && l.slice(prefix.length).trim() !== "");
    if (i < 0) return null;
    let value = lines[i].slice(prefix.length).trim();
    for (let j = i + 1; j < lines.length && /^\s+\S/.test(lines[j]); j++) value += ` ${lines[j].trim()}`;
    value = value.replace(/\s+/g, " ").trim();
    return value || null;
  };
  return { title: field("Title"), author: field("Author") };
}

/** Metadata sumber yang boleh ditulis ke reading_sessions: hanya yang bukan placeholder, dipotong 300 karakter. */
export function cleanSourceMeta(title: unknown, author: unknown): { source_title?: string; source_author?: string } {
  const out: { source_title?: string; source_author?: string } = {};
  if (typeof title === "string" && !isPlaceholderMeta(title)) out.source_title = title.trim().slice(0, 300);
  if (typeof author === "string" && !isPlaceholderMeta(author)) out.source_author = author.trim().slice(0, 300);
  return out;
}
