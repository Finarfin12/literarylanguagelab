import type { ClozePrompt, MatchPrompt, McqPrompt, OrderPrompt, GradeResult } from "../exercises/types";

export type PublicExercise = { id: string } & (
  | { type: "mcq"; prompt: McqPrompt }
  | { type: "cloze"; prompt: ClozePrompt }
  | { type: "order"; prompt: OrderPrompt }
  | { type: "match"; prompt: MatchPrompt }
);
export type JourneyStep =
  | { id: string; kind: "intro"; title: string; text: string }
  | { id: string; kind: "reading"; anchor: string }
  | { id: string; kind: "activity"; activityId: string; title: string };
export interface JourneyConfig { schemaVersion: 1; lessonSlug: string; revision: string; steps: JourneyStep[] }
export interface JourneySection { anchor: string; markdown: string }
export interface JourneyPresentation { config: JourneyConfig; sections: JourneySection[] }
export interface ActivityResult {
  activityId: string; operation: "answer" | "reveal"; assisted: boolean;
  grade: GradeResult | null; rationale: string;
}
export interface JourneySummary { total: number; independent: number; correct: number; assisted: number }
export interface PublicJourneySession {
  sessionId: string; revision: string; status: "active" | "finished";
  config: JourneyConfig; exercises: PublicExercise[]; results: ActivityResult[]; summary: JourneySummary | null;
}
export type JourneyOperation = "session" | "answer" | "reveal" | "finish";
export const POSITION_PREFIX = "lesson-journey-position:";
export function positionKey(user: string, lesson: string, revision: string) { return `${POSITION_PREFIX}${encodeURIComponent(user)}:${lesson}:${revision}`; }
export function clearJourneyPositions(storage: Storage) {
  try { for (let i = storage.length - 1; i >= 0; i--) { const key = storage.key(i); if (key?.startsWith(POSITION_PREFIX)) storage.removeItem(key); } } catch { /* Learning remains usable when storage is unavailable. */ }
}
export function clearJourneyBrowserPositions(getStorage:()=>Storage) { try { clearJourneyPositions(getStorage()); } catch { /* The browser can deny access to the storage getter itself. */ } }
