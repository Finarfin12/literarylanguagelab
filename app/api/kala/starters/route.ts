import { NextResponse } from "next/server";
import { loadKalaStarters } from "@/lib/kala-starters-server";
export async function GET(request: Request) {
  const excludeIds = (new URL(request.url).searchParams.get("exclude") ?? "").split(",").slice(0, 8).filter(id => /^[a-z]+-[a-z0-9]+$/.test(id));
  return NextResponse.json(await loadKalaStarters({ excludeIds }), { headers: { "Cache-Control": "private, no-store", "Vary": "Cookie" } });
}
