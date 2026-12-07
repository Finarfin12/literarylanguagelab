// R1a secures the existing 3/3/2/2 adaptive instrument; it does not calibrate CEFR.
import type { GeneratedQuestion, PlacementSection } from "@/lib/placement";
export const PLACEMENT_VERSION = "legacy-adaptive-v1-server";
export const PLACEMENT_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const PLACEMENT_ORDER: PlacementSection[] = ["reading", "reading", "reading", "grammar", "grammar", "grammar", "vocabulary", "vocabulary", "listening", "listening"];
export type SessionQuestion = GeneratedQuestion & { index: number; section: PlacementSection; level: string };
export interface PlacementState { questions: SessionQuestion[]; answers: string[] }
export interface PlacementResult { finalLevel: string; estimated: true; instrumentVersion: string; resultVersion?: "placement-advisory-v1"; scores: Record<PlacementSection | "total", number> }
export interface PlacementSession { id: string; user_id: string; version: number; state: PlacementState; status: "open" | "submitted" | "expired"; expires_at: string; result: PlacementResult | null }
export function validPlacementQuestion(value: unknown, section: PlacementSection): GeneratedQuestion {
  if (!value || typeof value !== "object") throw new Error("Invalid question");
  const q = value as Record<string, unknown>;
  const text = (v: unknown, max: number): v is string => typeof v === "string" && v.trim().length > 0 && v.length <= max;
  if (!text(q.question, 1000) || !Array.isArray(q.options) || q.options.length !== 4 || !q.options.every(v => text(v, 1000)) || new Set(q.options).size !== 4 || typeof q.correct !== "string" || !/^[A-D]$/.test(q.correct.trim().toUpperCase()) || !text(q.explanation_id, 4000)) throw new Error("Invalid question");
  if (section === "reading" && !text(q.passage, 6000)) throw new Error("Invalid passage");
  if (section === "listening" && !text(q.audio_text, 6000)) throw new Error("Invalid audio");
  return { question: q.question.trim(), options: q.options as string[], correct: q.correct.trim().toUpperCase(), explanation_id: q.explanation_id as string, ...(section === "reading" ? { passage: q.passage as string } : {}), ...(section === "listening" ? { audio_text: q.audio_text as string } : {}) };
}
export function nextPlacementLevel(state: PlacementState): string {
  if (!state.answers.length) return "B1";
  const i = state.answers.length - 1, q = state.questions[i];
  const n = PLACEMENT_LEVELS.indexOf(q.level as typeof PLACEMENT_LEVELS[number]);
  return PLACEMENT_LEVELS[Math.max(0, Math.min(5, n + (q.correct === state.answers[i] ? 1 : -1)))];
}
export function evaluatePlacement(state: PlacementState): PlacementResult {
  if (state.questions.length !== 10 || state.answers.length !== 10) throw new Error("Incomplete session");
  const tallies = Object.fromEntries(["reading", "grammar", "vocabulary", "listening"].map(s => [s, { correct: 0, total: 0, lastLevel: "B1" }])) as Record<PlacementSection, {correct: number; total: number; lastLevel: string}>;
  for (const [i, q] of state.questions.entries()) { if (q.section !== PLACEMENT_ORDER[i] || !/^[A-D]$/.test(state.answers[i])) throw new Error("Invalid session"); const s = tallies[q.section]; s.total++; s.correct += Number(q.correct === state.answers[i]); s.lastLevel = q.level; }
  // Preserve legacy mode/tie ordering. Reliability of this rule is deferred to R1b.
  const counts: Record<string, number> = {}; let best = "A1", count = 0;
  for (const t of Object.values(tallies)) counts[t.lastLevel] = (counts[t.lastLevel] || 0) + 1;
  for (const [l, n] of Object.entries(counts)) if (n > count) { best = l; count = n; }
  const scores = Object.fromEntries(Object.entries(tallies).map(([s, t]) => [s, Math.round(t.correct / t.total * 100)])) as Record<PlacementSection | "total", number>;
  scores.total = Math.round((scores.reading + scores.grammar + scores.vocabulary + scores.listening) / 4);
  return { finalLevel: best, estimated: true, instrumentVersion: PLACEMENT_VERSION, scores };
}
export function publicPlacement(session: PlacementSession) {
  const s = session.state, index = Math.max(0, s.questions.length - 1), q = s.questions[index];
  const answered = !!q && s.answers.length > index;
  return { sessionId: session.id, expiresAt: session.expires_at, index, total: 10, section: q?.section ?? PLACEMENT_ORDER[s.answers.length], question: q ? { index: q.index, section: q.section, question: q.question, options: q.options, passage: q.passage, audio_text: q.audio_text } : null, feedback: answered ? { selected: s.answers[index], correct: q.correct, explanation_id: q.explanation_id } : null, complete: s.answers.length === 10, result: session.result };
}
