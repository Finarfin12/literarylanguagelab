import { NextResponse } from "next/server";
import { checkIpRateLimit } from "@/lib/rate-limit";
import { IA_ERROR_MESSAGE, IA_FORBIDDEN_MESSAGE, IA_USER_AGENT, cleanOcrText, isAllowedIaItem, parseIaDownloadUrl } from "@/lib/internet-archive";
import { iaMetadataCached } from "@/lib/internet-archive-server";
import { buildReadableBlocks } from "@/lib/book-blocks";

import { gutenbergTextResponse } from "@/lib/gutenberg-text-response";

export const maxDuration = 30;

const MAX_TEXT_CHARS = 6_000_000;

// IA retains its existing transport; the Gutenberg deadline/cap does not apply here.
async function fetchIaText(url: string, extraHeaders: Record<string, string> = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      headers: { Accept: "text/plain,*/*;q=0.8", ...extraHeaders },
      signal: controller.signal,
    });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

function archiveError(error: string, status: number, code: string, canRetry: boolean) {
  return NextResponse.json({ error, code, canRetry }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rateLimitRes = await checkIpRateLimit(ip);
  if (rateLimitRes) {
    return NextResponse.json({ error: "Terlalu banyak permintaan. Silakan tunggu sebentar.", code: "RATE_LIMITED", canRetry: true }, { status: 429, headers: { "Retry-After": rateLimitRes.headers.get("Retry-After") ?? "60", "Cache-Control": "no-store" } });
  }

  const url = new URL(req.url);
  const sourceUrl = url.searchParams.get("url");

  // Internet Archive (A6): hanya /download/<id>/<berkas> dari item yang lolos penyaring hak cipta (dicek ulang di sini,
  // supaya URL yang diketik manual pun ditolak, IA6). Teks hasil OCR (_djvu.txt) dibersihkan sebelum dipecah menjadi blok.
  const ia = sourceUrl ? parseIaDownloadUrl(sourceUrl) : null;
  if (ia) {
    let phase = "headers";
    try {
      const meta = await iaMetadataCached(ia.id);
      if (!meta) return archiveError("Buku tidak ditemukan di Internet Archive.", 404, "BOOK_NOT_FOUND", false);
      if (!isAllowedIaItem(meta)) return archiveError(IA_FORBIDDEN_MESSAGE, 403, "UPSTREAM_FORBIDDEN", false);
      if (!(meta.files ?? []).some((f) => f.name === ia.file)) return archiveError("Berkas teks tidak ditemukan.", 404, "BOOK_NOT_FOUND", false);
      const res = await fetchIaText(sourceUrl as string, { "User-Agent": IA_USER_AGENT });
      if (!res.ok) {
        void res.body?.cancel().catch(() => {});
        return archiveError(IA_ERROR_MESSAGE, 502, "UPSTREAM_UNAVAILABLE", true);
      }
      phase = "body";
      const raw = (await res.text()).slice(0, MAX_TEXT_CHARS);
      const ocr = /_djvu\.txt$/i.test(ia.file) || url.searchParams.get("ocr") === "1";
      phase = "parse";
      const blocks = buildReadableBlocks(ocr ? cleanOcrText(raw) : raw);
      return NextResponse.json({ blocks, ocr }, { headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" } });
    } catch {
      console.error("archive_text", { bookId: ia.id, sourceKind: "internet-archive", phase, errorCode: "UPSTREAM_UNAVAILABLE" });
      return archiveError(IA_ERROR_MESSAGE, 502, "UPSTREAM_UNAVAILABLE", true);
    }
  }

  return gutenbergTextResponse(req);
}
