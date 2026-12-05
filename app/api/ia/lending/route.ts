import { NextResponse } from "next/server";
import { checkIpRateLimit } from "@/lib/rate-limit";
import { LENDING_ERROR_MESSAGE, LENDING_ROWS, buildLendingQuery, mapLendingDocs } from "@/lib/ia-lending";
import { iaSearchCached } from "@/lib/internet-archive-server";

/**
 * Buku yang bisa dipinjam (spek 08, P3): proxy OpenLibrary search.json, hanya ebook_access = borrowable dengan
 * lending_identifier_s sah. Rate limit per IP, timeout 8 detik, cache 5 menit, User-Agent generik. Tidak mengambil isi buku.
 */
export async function GET(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const limited = await checkIpRateLimit(`ia-lending:${ip}`);
  if (limited) return limited;

  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  if (!q) return NextResponse.json({ error: "Kata kunci wajib diisi." }, { status: 400 });
  if (q.length > 200) return NextResponse.json({ error: "Kata kunci terlalu panjang." }, { status: 400 });
  const pageParam = Number(url.searchParams.get("page"));
  const page = Number.isInteger(pageParam) && pageParam >= 1 && pageParam <= 200 ? pageParam : 1;

  try {
    // iaSearchCached: timeout 8 detik, cache 5 menit, User-Agent generik (dipakai juga untuk OpenLibrary)
    const data = (await iaSearchCached(buildLendingQuery(q, page))) as unknown as { docs?: unknown[]; numFound?: number };
    const items = mapLendingDocs(data.docs);
    const total = Number(data.numFound) || 0;
    return NextResponse.json({ items, total, hasMore: total > page * LENDING_ROWS }, { headers: { "Cache-Control": "s-maxage=300, stale-while-revalidate=600" } });
  } catch (error) {
    console.error("OpenLibrary lending error:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: LENDING_ERROR_MESSAGE }, { status: 502 });
  }
}
