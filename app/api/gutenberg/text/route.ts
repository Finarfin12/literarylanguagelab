import { NextResponse } from "next/server";
import { checkIpRateLimit } from "@/lib/rate-limit";
import { IA_ERROR_MESSAGE, IA_FORBIDDEN_MESSAGE, IA_USER_AGENT, cleanOcrText, isAllowedIaItem, parseIaDownloadUrl } from "@/lib/internet-archive";
import { iaMetadataCached } from "@/lib/internet-archive-server";
import { buildReadableBlocks, parseGutenbergHeader } from "@/lib/book-blocks";

const MAX_TEXT_CHARS = 6_000_000;

function isAllowedGutenbergUrl(value: string) {
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    const isGutenbergHost =
      hostname === "gutenberg.org" || hostname.endsWith(".gutenberg.org");

    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      isGutenbergHost
    );
  } catch {
    return false;
  }
}

async function fetchWithRetry(url: string, extraHeaders: Record<string, string> = {}) {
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

export async function GET(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rateLimitRes = await checkIpRateLimit(ip);
  if (rateLimitRes) {
    return rateLimitRes;
  }

  const url = new URL(req.url);
  const sourceUrl = url.searchParams.get("url");

  // Internet Archive (A6): hanya /download/<id>/<berkas> dari item yang lolos penyaring hak cipta (dicek ulang di sini,
  // supaya URL yang diketik manual pun ditolak, IA6). Teks hasil OCR (_djvu.txt) dibersihkan sebelum dipecah menjadi blok.
  const ia = sourceUrl ? parseIaDownloadUrl(sourceUrl) : null;
  if (ia) {
    try {
      const meta = await iaMetadataCached(ia.id);
      if (!meta) return NextResponse.json({ error: "Buku tidak ditemukan di Internet Archive." }, { status: 404 });
      if (!isAllowedIaItem(meta)) return NextResponse.json({ error: IA_FORBIDDEN_MESSAGE }, { status: 403 });
      if (!(meta.files ?? []).some((f) => f.name === ia.file)) return NextResponse.json({ error: "Berkas teks tidak ditemukan." }, { status: 404 });
      const res = await fetchWithRetry(sourceUrl as string, { "User-Agent": IA_USER_AGENT });
      if (!res.ok) return NextResponse.json({ error: IA_ERROR_MESSAGE }, { status: 502 });
      const raw = (await res.text()).slice(0, MAX_TEXT_CHARS);
      const ocr = /_djvu\.txt$/i.test(ia.file) || url.searchParams.get("ocr") === "1";
      const blocks = buildReadableBlocks(ocr ? cleanOcrText(raw) : raw);
      return NextResponse.json({ blocks, ocr }, { headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" } });
    } catch (error) {
      console.error("Internet Archive text proxy error:", error instanceof Error ? error.message : error);
      return NextResponse.json({ error: IA_ERROR_MESSAGE }, { status: 502 });
    }
  }

  if (!sourceUrl || !isAllowedGutenbergUrl(sourceUrl)) {
    return NextResponse.json(
      { error: "URL teks Gutenberg tidak valid." },
      { status: 400 }
    );
  }

  try {
    // meta=1: hanya judul dan penulis dari header teks (cadangan saat Gutendex mati); cukup awal berkas
    const metaOnly = url.searchParams.get("meta") === "1";
    const res = await fetchWithRetry(sourceUrl, metaOnly ? { Range: "bytes=0-8191" } : {});

    if (!res.ok) {
      return NextResponse.json(
        { error: "Gagal mengambil teks Gutenberg." },
        { status: res.status }
      );
    }

    const text = await res.text();
    const header = parseGutenbergHeader(text);
    if (metaOnly) {
      return NextResponse.json(header, { headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" } });
    }
    const blocks = buildReadableBlocks(text);
    return NextResponse.json({ blocks, title: header.title, author: header.author }, {
      headers: {
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch (error) {
    console.error("Gutenberg text proxy error:", error);
    return NextResponse.json(
      { error: "Gagal menghubungi Project Gutenberg." },
      { status: 502 }
    );
  }
}
