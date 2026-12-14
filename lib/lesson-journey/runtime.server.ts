import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { JourneyRepository } from "./repository.server";
import { createJourneyService } from "./service.server.ts";
import { postgresJourneyRepository } from "./postgres-repository.server.ts";
import { loadJourneyPresentation, loadJourneyRevision } from "./catalog.server.ts";
import type { JourneyPresentation } from "./contracts";

// No credentials, missing migration, unpublished/retired seed, or unavailable RPC => complete reading.
// Never substitute in-memory persistence in a deployed application.
export function productionJourneyRepository(): JourneyRepository | null {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url || !key) return null;
  try {
    const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
    return postgresJourneyRepository({async call(name,parameters) {
      const {data,error}=await client.rpc(name,parameters);
      if(error) throw error;
      return data;
    }});
  } catch { return null; }
}
export function productionJourneyService(): ReturnType<typeof createJourneyService> | null {
  const repository=productionJourneyRepository();
  return repository?createJourneyService({repository,revision:()=>null,isPublished:async()=>false}):null;
}
/** Kesiapan SSR tidak memulai sesi; seluruh operasi tulis memerlukan aksi POST. */
export async function enabledJourneyForLesson(lesson: string, body: string, userId?:string, flagOn=true): Promise<JourneyPresentation | null> {
  const presentation=loadJourneyPresentation(lesson,body), expected=presentation?loadJourneyRevision(lesson,presentation.config.revision,body):null;
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!presentation || !expected || !userId || !flagOn || !url || !key) return null;
  const started=Date.now(), controller=new AbortController();
  let timer:ReturnType<typeof setTimeout>|undefined;
  let reason='unavailable';
  try {
    const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
    const timeout=new Promise<never>((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(new Error('READINESS_TIMEOUT'));},5000);});
    const {data,error}=await Promise.race([client.rpc('journey_readiness_v1',{p_user:userId,p_lesson:lesson,p_revision:presentation.config.revision}).abortSignal(controller.signal),timeout]);
    if(error) throw new Error('READINESS_UNAVAILABLE');
    if(data?.revision!==presentation.config.revision || data?.keyVersion!==expected.keyVersion){reason='hash_mismatch';return null;}
    reason='ready';return presentation;
  } catch(error) { reason=error instanceof Error && error.message==='READINESS_TIMEOUT'?'timeout':'unavailable';return null; }
  finally {clearTimeout(timer);console.info(JSON.stringify({event:'journey_readiness',reason,durationMs:Date.now()-started}));}
}
