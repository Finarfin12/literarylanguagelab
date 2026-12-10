import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { JourneyRepository } from "./repository.server";
import { createJourneyService } from "./service.server.ts";
import { postgresJourneyRepository } from "./postgres-repository.server.ts";
import { loadPilotPresentation } from "./catalog.server.ts";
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
/** Bootstrap through the same atomic resume RPC, with the authenticated actor from the page.
 * This may create the initial session, never a new practice/blank retry. Missing seed fails closed.
 * Client bootstrap replays that UUID. No schema/table grant or extra diagnostic RPC is required. */
export async function enabledJourneyForLesson(lesson: string, body: string, userId?:string): Promise<JourneyPresentation | null> {
  const presentation=loadPilotPresentation(lesson,body), service=productionJourneyService();
  if(!presentation || !service || !userId) return null;
  try {
    await service.execute("session",userId,{lessonSlug:lesson,revision:presentation.config.revision});
    return presentation;
  } catch { return null; }
}
