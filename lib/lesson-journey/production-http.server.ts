import "server-only";
import { requireUser } from "@/lib/auth";
import { NextResponse } from "next/server";
import { journeyHttp } from "./http.server.ts";
import { productionJourneyService } from "./runtime.server.ts";
import type { JourneyOperation } from "./contracts";
import { getFeatureFlagStatus } from "@/lib/ai/flags";
import { originAllowed } from "@/lib/mcp/auth";
export async function productionJourneyHttp(req: Request, operation: JourneyOperation) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  // Mengikuti pola MCP: klien non-browser boleh tanpa Origin; browser lintas origin/site ditolak.
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (req.headers.get("sec-fetch-site") === "cross-site" || !originAllowed(req.headers.get("origin"), host)) {
    return NextResponse.json({error:"Asal permintaan tidak diizinkan."},{status:403,headers:{"Cache-Control":"private, no-store"}});
  }
  const flags=await getFeatureFlagStatus({fresh:true});
  if(!flags.readable || flags.flags.modul_belajar!==true) {
    return NextResponse.json({error:"Latihan bertahap sedang dinonaktifkan.",code:"PILOT_UNAVAILABLE"},{status:503,headers:{"Cache-Control":"private, no-store"}});
  }
  return journeyHttp(req,operation,auth.user.id,productionJourneyService());
}
