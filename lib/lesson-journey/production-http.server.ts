import "server-only";
import { requireUser } from "@/lib/auth";
import { NextResponse } from "next/server";
import { journeyHttp } from "./http.server.ts";
import { productionJourneyService } from "./runtime.server.ts";
import type { JourneyOperation } from "./contracts";
export async function productionJourneyHttp(req: Request, operation: JourneyOperation) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  return journeyHttp(req,operation,auth.user.id,productionJourneyService());
}
