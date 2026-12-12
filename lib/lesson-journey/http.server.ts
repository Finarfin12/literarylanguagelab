import "server-only";
import { JourneyFault, type createJourneyService } from "./service.server.ts";
import type { JourneyOperation } from "./contracts";
type Service = ReturnType<typeof createJourneyService>;
async function jsonBody(req: Request) {
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) throw new JourneyFault(415,"INVALID_CONTENT_TYPE","Gunakan permintaan JSON.");
  const reader = req.body?.getReader(); if (!reader) throw new JourneyFault(400,"INVALID_REQUEST","Permintaan kosong.");
  const chunks: Uint8Array[] = []; let size = 0;
  try {
    while (true) { const {done,value} = await reader.read(); if(done)break; size += value.byteLength; if(size>8192){await reader.cancel();throw new JourneyFault(413,"REQUEST_TOO_LARGE","Jawaban terlalu panjang.");}chunks.push(value); }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size); let offset=0; for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}
  try { return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes)); } catch { throw new JourneyFault(400,"INVALID_REQUEST","Permintaan JSON tidak valid."); }
}
export async function journeyHttp(req: Request, operation: JourneyOperation, userId: string | null, service: Service | null) {
  const headers = {"Cache-Control":"private, no-store","Vary":"Cookie"};
  try {
    if (!userId) throw new JourneyFault(401,"UNAUTHORIZED","Silakan masuk untuk belajar.");
    if (!service) throw new JourneyFault(503,"PILOT_UNAVAILABLE","Latihan bertahap belum diaktifkan.");
    const result = await service.execute(operation,userId,await jsonBody(req));
    return Response.json(result,{headers});
  } catch(error) {
    const known = error instanceof JourneyFault;
    return Response.json({error:known?error.message:"Hasil belum tersimpan. Coba kirim lagi.",code:known?error.code:"PERSIST_FAILED"},{status:known?error.status:503,headers});
  }
}
