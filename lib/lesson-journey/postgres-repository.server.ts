import "server-only";
import { JOURNEY_ACTIVITIES } from "./registry.server.ts";
import { gradeAnswer, validateExerciseDraft } from "../exercises/grade.ts";
import type { ActivityResult, JourneyConfig, JourneyOperation, JourneySummary, PublicJourneySession } from "./contracts";
import type { AtomicJourneyRepository } from "./repository.server";
import { JourneyFault, publicExercise, responseFor, validateJourneyRequest } from "./service.server.ts";
import { canonicalArtifact, revisionKeyVersion, type PrivateActivity } from "./pilots.server.ts";

export interface JourneyRpcTransport {
  /** Resolve only after COMMIT; reject ambiguous/failed commits. No silent retries. */
  call(name: string, parameters: Record<string, unknown>): Promise<unknown>;
}
const messages: Record<string, number> = {
  UNAUTHORIZED:401, SESSION_UNAVAILABLE:404, ACTIVITY_UNAVAILABLE:404, LESSON_UNAVAILABLE:404,
  REVISION_UNAVAILABLE:409, REVISION_MISMATCH:409, ANSWER_CONFLICT:409, ALREADY_REVEALED:409,
  SESSION_FINISHED:409, INCOMPLETE:409, INVALID_REQUEST:400, INVALID_EVALUATION:400, REQUEST_TOO_LARGE:413,
};
export function rpcFault(error: unknown): never {
  const code = error && typeof error === "object" && "message" in error ? String(error.message) : "";
  if (Object.hasOwn(messages, code)) throw new JourneyFault(messages[code], code === "REVISION_UNAVAILABLE" ? "REVISION_MISMATCH" : code,
    code === "UNAUTHORIZED" ? "Silakan masuk untuk belajar." : "Permintaan latihan belum dapat disimpan. Muat ulang sesi.");
  // Never serialize SQL, key material, connection strings, or provider diagnostics.
  throw new JourneyFault(503, "PERSIST_FAILED", "Hasil belum tersimpan. Coba kirim lagi.");
}
interface SessionRow { id:string; user_id:string; lesson_slug:string; key_version:string; status:"active"|"finished"; summary:JourneySummary|null }
interface ResumeRow { session:SessionRow; revision:string; manifest:JourneyConfig; results:ActivityResult[] }
interface PrivateRow extends ResumeRow { keyVersion:string; activities:{activity_id:string;type:string;prompt:object;answer:object;explanation:string;option_rationales:Record<string,string>}[] }
const resultProjection = (r:ActivityResult):ActivityResult => ({activityId:r.activityId,operation:r.operation,assisted:r.assisted,
  grade:r.grade?{correct:r.grade.correct,score:r.grade.score,expected:r.grade.expected}:null,rationale:r.rationale});
const summaryProjection = (s:JourneySummary):JourneySummary => ({total:s.total,independent:s.independent,correct:s.correct,assisted:s.assisted});
function projectConfig(c:JourneyConfig):JourneyConfig {
  return {schemaVersion:1,lessonSlug:c.lessonSlug,revision:c.revision,steps:c.steps.map(s=>s.kind==="reading"?{id:s.id,kind:s.kind,anchor:s.anchor}:
    s.kind==="activity"?{id:s.id,kind:s.kind,activityId:s.activityId,title:s.title}:{id:s.id,kind:s.kind,title:s.title,text:s.text})};
}
/** Atomic-command adapter: every mutation is one committed SECURITY DEFINER RPC. */
export function postgresJourneyRepository(transport:JourneyRpcTransport):AtomicJourneyRepository {
  async function call<T>(name:string, parameters:Record<string,unknown>):Promise<T> {
    try { return await transport.call(name,parameters) as T; } catch(error) { return rpcFault(error); }
  }
  function revision(row:ResumeRow, privateActivities?:PrivateActivity[]) {
    const c=row.manifest, known=JOURNEY_ACTIVITIES[row.session.lesson_slug];
    if (!known || c.lessonSlug!==row.session.lesson_slug || c.revision!==row.revision || c.schemaVersion!==1 ||
      row.session.key_version!==revisionKeyVersion(c,privateActivities??known) ||
      (privateActivities && row.session.key_version!==revisionKeyVersion(c,known))) {
      throw new JourneyFault(409,"REVISION_MISMATCH","Versi latihan berubah. Muat ulang dari pelajaran.");
    }
    const ids=known.map(a=>a.id), configured=c.steps.filter(s=>s.kind==="activity").map(s=>s.activityId);
    if(configured.length!==3 || new Set(configured).size!==3 || configured.some(id=>!ids.includes(id)))
      throw new JourneyFault(409,"REVISION_MISMATCH","Konfigurasi latihan belum tersedia.");
    return known;
  }
  return {async executeAtomic(operation:JourneyOperation,userId:string,raw:Record<string,unknown>) {
    validateJourneyRequest(operation,userId,raw);
    if (operation==="session") {
      const row=await call<ResumeRow>("journey_resume_v1",{p_user:userId,p_lesson:raw.lessonSlug,p_revision:raw.revision});
      const activities=revision(row);
      if(row.session.user_id!==userId) throw new JourneyFault(404,"SESSION_UNAVAILABLE","Sesi tidak ditemukan.");
      const response:PublicJourneySession={sessionId:row.session.id,revision:row.revision,status:row.session.status,
        config:projectConfig(row.manifest),exercises:activities.map(publicExercise),results:row.results.map(resultProjection),
        summary:row.session.summary?summaryProjection(row.session.summary):null};
      return response; // Server-selected UUID, including a concurrent winner, always wins.
    }
    if(operation==="finish") return summaryProjection(await call<JourneySummary>("journey_finish_v1",{p_user:userId,p_session:raw.sessionId,p_revision:raw.revision}));
    const row=await call<PrivateRow>("journey_private_revision_v1",{p_user:userId,p_session:raw.sessionId,p_revision:raw.revision});
    if(row.session.user_id!==userId || row.keyVersion!==row.session.key_version) throw new JourneyFault(409,"REVISION_MISMATCH","Versi latihan berubah.");
    const activities=row.activities.map(k=>{
      const checked=validateExerciseDraft({cefr_level:"A2",topic_slug:null,unit_slug:null,tags:["strict-spelling"],type:k.type,
        prompt:k.prompt,answer:k.answer,explanation_id:k.explanation});
      if(!checked.ok) throw new JourneyFault(409,"REVISION_MISMATCH","Versi latihan belum tersedia.");
      return {id:k.activity_id,exercise:checked.value,rationales:k.option_rationales};
    });
    revision(row,activities);
    const a=activities.find(a=>a.id===raw.activityId);
    if(!a) throw new JourneyFault(404,"ACTIVITY_UNAVAILABLE","Aktivitas tidak termasuk sesi ini.");
    const response=operation==="answer"?responseFor(a,raw.response):null;
    const evaluated=response?gradeAnswer(a.exercise,response):null;
    const evaluation=evaluated?{correct:evaluated.correct,score:evaluated.score,expected:evaluated.expected}:null;
    const result=await call<ActivityResult>("journey_record_v1",{p_user:userId,p_session:raw.sessionId,p_revision:raw.revision,
      p_key_version:row.keyVersion,p_activity:a.id,p_operation:operation,p_response:response,p_evaluation:evaluation});
    return resultProjection(result);
  }};
}

// Exported for seed/readback comparison; strings and arrays remain byte/order sensitive.
export const canonicalJourneyArtifact = canonicalArtifact;
