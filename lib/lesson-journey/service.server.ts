import "server-only";
import { randomUUID } from "node:crypto";
import { gradeAnswer } from "../exercises/grade.ts";
import type { ExerciseResponse } from "../exercises/types";
import type { JourneyConfig, JourneyOperation, PublicExercise, PublicJourneySession, ActivityResult, JourneySummary } from "./contracts";
import type { JourneyRepository, StoredSession, StoredResult } from "./repository.server";
import type { PrivateActivity } from "./pilots.server";

export class JourneyFault extends Error {
  status: number; code: string;
  constructor(status: number, code: string, message: string) { super(message); this.status=status; this.code=code; }
}
const reject = (code = "INVALID_REQUEST", message = "Permintaan latihan tidak valid.", status = 400): never => { throw new JourneyFault(status, code, message); };
const record = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const exact = (x: Record<string, unknown>, keys: string[]) => Object.keys(x).every(k => keys.includes(k)) && keys.every(k => Object.hasOwn(x, k));
const str = (x: unknown): x is string => typeof x === "string" && x.length <= 300;
const strings = (x: unknown, count: number): x is string[] => Array.isArray(x) && x.length === count && x.every(str);
/** Repeated at both HTTP service and atomic adapter boundaries, before any database call. */
export function validateJourneyRequest(operation: JourneyOperation, userId: string, raw: unknown): asserts raw is Record<string, unknown> {
  if (!userId) return reject("UNAUTHORIZED", "Silakan masuk untuk belajar.",401);
  if (!["session","answer","reveal","finish"].includes(operation) || !record(raw)) return reject();
  if (Buffer.byteLength(JSON.stringify(raw), "utf8") > 8192) return reject("REQUEST_TOO_LARGE", "Jawaban terlalu panjang.",413);
  const fields = operation === "session" ? ["lessonSlug","revision"] : operation === "answer" ? ["sessionId","revision","activityId","response"] : operation === "reveal" ? ["sessionId","revision","activityId"] : ["sessionId","revision"];
  if (!exact(raw,fields) || typeof raw.revision !== "string" || !/^(?:b0|pilot)-r\d+-\d{8}$/.test(raw.revision)) return reject();
  if (operation === "session") {
    if (typeof raw.lessonSlug !== "string" || !/^[a-z0-9-]{2,100}$/.test(raw.lessonSlug)) return reject();
  } else {
    if (typeof raw.sessionId !== "string" || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(raw.sessionId)) return reject();
    if ((operation === "answer" || operation === "reveal") && (typeof raw.activityId !== "string" || raw.activityId.length > 100)) return reject();
  }
}
/** JSONB-like structural equality: object key order ignored, string content/array order preserved. */
export function canonicalResponse(x: unknown): string {
  if (Array.isArray(x)) return `[${x.map(canonicalResponse).join(",")}]`;
  if (record(x)) return `{${Object.keys(x).sort().map(k => JSON.stringify(k) + ":" + canonicalResponse(x[k])).join(",")}}`;
  return JSON.stringify(x);
}
export function responseFor(activity: PrivateActivity, raw: unknown): ExerciseResponse {
  if (!record(raw) || Buffer.byteLength(JSON.stringify(raw), "utf8") > 4000) return reject();
  const e = activity.exercise;
  if (e.type === "mcq" && exact(raw, ["choice"]) && str(raw.choice) && e.prompt.options.includes(raw.choice)) return { choice: raw.choice };
  if (e.type === "cloze" && exact(raw, ["blanks"]) && strings(raw.blanks, (e.prompt.text.match(/___/g) ?? []).length)) return { blanks: raw.blanks };
  if (e.type === "order" && exact(raw, ["order"]) && strings(raw.order, e.prompt.tokens.length)) {
    const remaining = [...e.prompt.tokens]; for (const token of raw.order) { const i = remaining.indexOf(token); if (i < 0) return reject(); remaining.splice(i, 1); }
    return { order: raw.order };
  }
  if (e.type === "match" && exact(raw, ["pairs"]) && record(raw.pairs) && exact(raw.pairs, e.prompt.lefts) && Object.values(raw.pairs).every(v => str(v) && e.prompt.rights.includes(v)) && new Set(Object.values(raw.pairs)).size === e.prompt.rights.length) return { pairs: raw.pairs as Record<string,string> };
  return reject();
}
/** Explicit projection: never serialize the private exercise/rationale object. */
export function publicExercise(a: PrivateActivity): PublicExercise {
  const e = a.exercise;
  if (e.type === "mcq") return { id:a.id, type:e.type, prompt:{question:e.prompt.question, options:[...e.prompt.options]} };
  if (e.type === "cloze") return { id:a.id, type:e.type, prompt:{text:e.prompt.text, ...(e.prompt.hint ? {hint:e.prompt.hint}: {})} };
  if (e.type === "order") return { id:a.id, type:e.type, prompt:{tokens:[...e.prompt.tokens], ...(e.prompt.hint ? {hint:e.prompt.hint}: {})} };
  if (e.type === "match") return { id:a.id, type:e.type, prompt:{lefts:[...e.prompt.lefts],rights:[...e.prompt.rights],...(e.prompt.instruction ? {instruction:e.prompt.instruction}: {})} };
  return reject("UNSUPPORTED_TYPE", "Jenis latihan belum didukung.");
}
const publicResult = (r: StoredResult): ActivityResult => ({ activityId:r.activityId,operation:r.operation,assisted:r.assisted,grade:r.grade,rationale:r.rationale });
export interface JourneyRevision { config: JourneyConfig; keyVersion: string; retired: boolean; activities: PrivateActivity[] }
export interface JourneyDependencies {
  repository: JourneyRepository;
  revision: (lesson: string, revision: string) => JourneyRevision | null;
  isPublished: (lesson: string) => Promise<boolean>;
}
export function createJourneyService(deps: JourneyDependencies) {
  const revision = (lesson: string, version: string) => {
    const r = deps.revision(lesson, version);
    if (!r || r.retired || r.config.lessonSlug !== lesson || r.config.revision !== version) return reject("REVISION_MISMATCH", "Versi latihan berubah. Mulai ulang dari pelajaran.", 409);
    const ids = r.activities.map(a => a.id), configured = r.config.steps.filter(s => s.kind === "activity").map(s => s.activityId);
    if (new Set(ids).size !== 3 || ids.length !== 3 || configured.length !== 3 || new Set(configured).size !== 3 || configured.some(id => !ids.includes(id))) return reject("REVISION_MISMATCH", "Konfigurasi latihan belum tersedia.",409);
    return r;
  };
  const publicSession = (s: StoredSession, r: JourneyRevision): PublicJourneySession => ({ sessionId:s.id,revision:s.revision,status:s.status,config:{schemaVersion:1,lessonSlug:r.config.lessonSlug,revision:r.config.revision,steps:r.config.steps.map(step=>step.kind==="reading"?{id:step.id,kind:step.kind,anchor:step.anchor}:step.kind==="activity"?{id:step.id,kind:step.kind,activityId:step.activityId,title:step.title}:{id:step.id,kind:step.kind,title:step.title,text:step.text})},exercises:r.activities.map(publicExercise),results:s.results.map(publicResult),summary:s.summary });
  return {
    async execute(operation: JourneyOperation, userId: string, raw: unknown): Promise<PublicJourneySession | ActivityResult | JourneySummary> {
      validateJourneyRequest(operation,userId,raw);
      if (typeof raw.revision !== "string") return reject();
      if (operation === "session") {
        if (typeof raw.lessonSlug !== "string" || !/^[a-z0-9-]{2,100}$/.test(raw.lessonSlug)) return reject();
        if ("executeAtomic" in deps.repository) return deps.repository.executeAtomic(operation, userId, raw);
        const lesson = raw.lessonSlug, version = raw.revision, r = revision(lesson, version);
        if (!await deps.isPublished(lesson)) return reject("LESSON_UNAVAILABLE", "Pelajaran belum tersedia.",404);
        return deps.repository.transaction(async tx => {
          const existing = await tx.resume(userId, lesson, version);
          if (existing) { if (existing.keyVersion !== r.keyVersion) return reject("REVISION_MISMATCH", "Versi latihan berubah. Mulai ulang.",409); return publicSession(existing,r); }
          const session: StoredSession = {id:randomUUID(),userId,lessonSlug:lesson,revision:version,keyVersion:r.keyVersion,status:"active",results:[],summary:null};
          await tx.create(session); return publicSession(session,r);
        });
      }
      if (typeof raw.sessionId !== "string" || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(raw.sessionId)) return reject();
      if ((operation === "answer" || operation === "reveal") && typeof raw.activityId !== "string") return reject();
      if ("executeAtomic" in deps.repository) return deps.repository.executeAtomic(operation, userId, raw);
      const sessionId = raw.sessionId;
      return deps.repository.transaction(async tx => {
        const s = await tx.get(sessionId);
        if (!s || s.userId !== userId) return reject("SESSION_UNAVAILABLE", "Sesi tidak ditemukan.",404);
        if (s.revision !== raw.revision) return reject("REVISION_MISMATCH", "Versi latihan berubah. Mulai ulang.",409);
        const r = revision(s.lessonSlug,s.revision);
        if (r.keyVersion !== s.keyVersion) return reject("REVISION_MISMATCH", "Versi kunci latihan berubah. Mulai ulang.",409);
        if (!await deps.isPublished(s.lessonSlug)) return reject("LESSON_UNAVAILABLE", "Pelajaran belum tersedia.",404);
        if (operation === "finish") {
          if (s.status === "finished" && s.summary) return s.summary;
          if (s.results.length !== r.activities.length || r.activities.some(a => !s.results.some(x => x.activityId === a.id))) return reject("INCOMPLETE", "Selesaikan aktivitas atau buka penjelasannya terlebih dahulu.",409);
          const independent = s.results.filter(x => !x.assisted);
          const summary = {total:s.results.length,independent:independent.length,correct:independent.filter(x => x.grade?.correct).length,assisted:s.results.filter(x => x.assisted).length};
          await tx.finish(s.id,summary); return summary;
        }
        if (typeof raw.activityId !== "string") return reject();
        const a = r.activities.find(a => a.id === raw.activityId);
        if (!a) return reject("ACTIVITY_UNAVAILABLE", "Aktivitas tidak termasuk sesi ini.",404);
        const response = operation === "answer" ? responseFor(a, raw.response) : null;
        const canonical = response === null ? null : canonicalResponse(response);
        const previous = s.results.find(x => x.activityId === a.id);
        if (previous) {
          if (operation === "reveal") return publicResult(previous);
          if (previous.operation === "answer" && previous.canonicalResponse === canonical) return publicResult(previous);
          return reject(previous.assisted ? "ALREADY_REVEALED" : "ANSWER_CONFLICT", "Hasil pertama sudah tersimpan. Gunakan Coba lagi untuk latihan tanpa pencatatan.",409);
        }
        if (s.status !== "active") return reject("SESSION_FINISHED", "Sesi sudah selesai.",409);
        const grade = response === null ? null : gradeAnswer(a.exercise,response);
        const rationale = response && "choice" in response ? a.rationales[response.choice] ?? a.exercise.explanation_id : a.exercise.explanation_id;
        const result: StoredResult = {activityId:a.id,operation:operation === "answer" ? "answer":"reveal",assisted:operation === "reveal",grade,rationale,canonicalResponse:canonical};
        await tx.insert(s.id,result); return publicResult(result);
      });
    }
  };
}
