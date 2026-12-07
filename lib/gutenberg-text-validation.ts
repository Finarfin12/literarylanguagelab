import { GutenbergFetchError, validateGutenbergTextUrl } from "./gutenberg-fetch.ts";
import { parseGutenbergHeader } from "./book-blocks.ts";

/** Request identity comes from the resource path, never a client-supplied title. */
export function gutenbergSource(value: string | null): { url: string; bookId: string } {
  try {
    const u = new URL(value ?? "");
    if (!["http:", "https:"].includes(u.protocol) || u.port) throw new Error();
    u.protocol = "https:";
    const match = u.pathname.match(/^\/cache\/epub\/([1-9]\d*)\/pg\1\.txt$/)
      ?? u.pathname.match(/^\/ebooks\/([1-9]\d*)\.txt\.utf-8$/);
    if (!match) throw new Error();
    return { url: validateGutenbergTextUrl(u.href, match[1]), bookId: match[1] };
  } catch { throw new GutenbergFetchError("INVALID_URL"); }
}

export function validateTextHeaders(response: Response, metadata: boolean): void {
  const type = response.headers.get("content-type") ?? "";
  const parts = type.toLowerCase().split(";").map(s => s.trim());
  const charsetParts = parts.filter(s => /^charset\s*=/.test(s));
  const charset = charsetParts[0]?.replace(/^charset\s*=\s*/, "").replace(/^"|"$/g, "");
  if (parts[0] !== "text/plain" || charsetParts.length > 1 || (charset !== undefined && !["utf-8", "utf8", "us-ascii"].includes(charset))) {
    throw new GutenbergFetchError("INVALID_TEXT");
  }
  if ((!metadata && response.status !== 200) || (metadata && ![200, 206].includes(response.status))) {
    throw new GutenbergFetchError("INVALID_TEXT");
  }
  if (response.status === 206 && !/^bytes 0-\d+\/(?:\d+|\*)$/.test(response.headers.get("content-range") ?? "")) {
    throw new GutenbergFetchError("INVALID_TEXT");
  }
}

const normal = (s: string) => s.normalize("NFKC").toLocaleLowerCase("en-US")
  .replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
// These identities were verified in the saved official headers, not fetched on the hot path.
const known: Record<string, { title: string; author: string; language: string; translator?: string }> = {
  "1400": { title: "Great Expectations", author: "Charles Dickens", language: "English" },
  "48023": { title: "Kaksi kaupunkia", author: "Charles Dickens", language: "Finnish", translator: "Saimi Järnefelt" },
};

export function validateGutenbergText(text: string, bookId: string, metadata: boolean, partial = false) {
  if (/<\s*(?:!doctype\s+html|html|head|body|script)\b/i.test(text) || text.includes("\0")) {
    throw new GutenbergFetchError("INVALID_TEXT");
  }
  const start = /\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK\s+([\s\S]*?)\s*\*\*\*/i.exec(text);
  let head = text.slice(0, start?.index ?? 8192).replace(/\r\n?/g, "\n");
  const ids = [...head.matchAll(/\[e-?book\s*#\s*(\d+)\]/gi)].map(m => m[1]);
  if (ids.some(id => id !== bookId)) throw new GutenbergFetchError("INVALID_TEXT");
  if (metadata && partial && !start) {
    // A byte cap can cut a header field or its continuation: return complete groups only.
    head = head.slice(0, Math.max(0, head.lastIndexOf("\n\n")));
  }
  const header = parseGutenbergHeader(head);
  const language = /^Language:\s*(.+)$/im.exec(head)?.[1].trim() ?? null;
  const translator = /^Translator:\s*(.+)$/im.exec(head)?.[1].trim() ?? null;
  const expected = known[bookId];
  if (expected && ((header.title && normal(header.title) !== normal(expected.title))
    || (header.author && normal(header.author) !== normal(expected.author))
    || (language && normal(language) !== normal(expected.language))
    || (translator && expected.translator && normal(translator) !== normal(expected.translator)))) {
    throw new GutenbergFetchError("INVALID_TEXT");
  }
  if (metadata) return header;
  const end = /\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK\s+([\s\S]*?)\s*\*\*\*/i.exec(text);
  if (!ids.includes(bookId) || !header.title || !header.author || !language || !start || !end || end.index <= start.index + start[0].length) {
    throw new GutenbergFetchError("INVALID_TEXT");
  }
  for (const marker of [start[1], end[1]]) {
    if (normal(marker) === normal(header.title) || marker.trim() === bookId) continue;
    // Older official wrappers append ", by Author". Validate both parts rather than
    // blindly removing an arbitrary suffix (which could hide another title/edition).
    const credited = /^([\s\S]*),\s+by\s+([\s\S]+)$/i.exec(marker);
    if (!credited || normal(credited[1]) !== normal(header.title) || normal(credited[2]) !== normal(header.author)) throw new GutenbergFetchError("INVALID_TEXT");
  }
  if (!text.slice(start.index + start[0].length, end.index).trim()) throw new GutenbergFetchError("INVALID_TEXT");
  return header;
}
