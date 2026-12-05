import { NextResponse } from "next/server";
import { checkIpRateLimit } from "@/lib/rate-limit";
import { IA_ERROR_MESSAGE, IA_FORBIDDEN_MESSAGE, iaDownloadUrl, isAllowedIaItem, isValidIaId, pickTextFile } from "@/lib/internet-archive";
import { iaMetadataCached } from "@/lib/internet-archive-server";

const first = (v: unknown): string => (Array.isArray(v) ? String(v[0] ?? "") : typeof v === "string" ? v : "");

/**
 * Metadata buku Internet Archive untuk pembaca (A6, IA4-IA7): judul, penulis, URL teks (dibentuk di server) dan apakah
 * teksnya hasil OCR. Item yang tidak lolos penyaring hak cipta ditolak (403) walau identifier diketik manual (IA6).
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const limited = await checkIpRateLimit(`ia:${ip}`);
  if (limited) return limited;

  const { id } = await params;
  if (!isValidIaId(id)) return NextResponse.json({ error: "Identifier Internet Archive tidak valid." }, { status: 400 });

  try {
    const meta = await iaMetadataCached(id);
    if (!meta) return NextResponse.json({ error: "Buku tidak ditemukan di Internet Archive." }, { status: 404 });
    if (!isAllowedIaItem(meta)) return NextResponse.json({ error: IA_FORBIDDEN_MESSAGE }, { status: 403 });
    const file = pickTextFile(meta.files);
    const textUrl = file ? iaDownloadUrl(id, file.name) : null;
    if (!file || !textUrl) return NextResponse.json({ error: "Teks buku ini belum tersedia di Internet Archive." }, { status: 404 });
    return NextResponse.json(
      { id, title: first(meta.metadata?.title) || id, author: first(meta.metadata?.creator) || "Unknown", textUrl, ocr: file.ocr },
      { headers: { "Cache-Control": "s-maxage=3600, stale-while-revalidate=86400" } },
    );
  } catch (error) {
    console.error("Internet Archive metadata error:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: IA_ERROR_MESSAGE }, { status: 502 });
  }
}
