import { NextResponse } from "next/server";
import { checkIpRateLimit } from "@/lib/rate-limit";
import { IA_ERROR_MESSAGE, IA_ROWS, buildIaQuery, mapIaDoc, rankIaDocs, type IaBookResult, type IaDoc } from "@/lib/internet-archive";
import { iaSearchCached } from "@/lib/internet-archive-server";

/**
 * Pencarian Internet Archive (A6, IA2-IA3, IA7): proxy advancedsearch dengan penyaring hak cipta wajib, urutan koleksi
 * gutenberg lebih dulu lalu unduhan terbanyak, 20 hasil per halaman. Rate limit per IP, timeout 8 detik, cache 5 menit.
 */
export async function GET(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const limited = await checkIpRateLimit(`ia:${ip}`);
  if (limited) return limited;

  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  if (!q) return NextResponse.json({ error: "Kata kunci wajib diisi." }, { status: 400 });
  if (q.length > 200) return NextResponse.json({ error: "Kata kunci terlalu panjang." }, { status: 400 });
  const query = buildIaQuery(q);
  if (!query) return NextResponse.json({ error: "Kata kunci tidak valid." }, { status: 400 });

  const pageParam = Number(url.searchParams.get("page"));
  const page = Number.isInteger(pageParam) && pageParam >= 1 && pageParam <= 200 ? pageParam : 1;

  const params = [
    `q=${encodeURIComponent(query)}`,
    ...["identifier", "title", "creator", "subject", "collection", "downloads"].map((f) => `fl[]=${f}`),
    "sort[]=" + encodeURIComponent("downloads desc"),
    `rows=${IA_ROWS}`,
    `page=${page}`,
    "output=json",
  ].join("&");

  try {
    const data = await iaSearchCached(`https://archive.org/advancedsearch.php?${params}`);
    const docs = rankIaDocs((data.response?.docs ?? []) as IaDoc[]);
    const items = docs.map(mapIaDoc).filter((b): b is IaBookResult => b !== null);
    const total = Number(data.response?.numFound) || 0;
    return NextResponse.json({ items, total, hasMore: total > page * IA_ROWS }, { headers: { "Cache-Control": "s-maxage=300, stale-while-revalidate=600" } });
  } catch (error) {
    console.error("Internet Archive search error:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: IA_ERROR_MESSAGE }, { status: 502 });
  }
}
