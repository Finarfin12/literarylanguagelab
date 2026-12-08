import "server-only";
import type { ActivityResult, JourneySummary } from "./contracts";
export interface StoredResult extends ActivityResult { canonicalResponse: string | null }
export interface StoredSession {
  id: string; userId: string; lessonSlug: string; revision: string; keyVersion: string;
  status: "active" | "finished"; results: StoredResult[]; summary: JourneySummary | null;
}
export interface JourneyTransaction {
  /** Prefer active, otherwise latest finished. Bootstrap never silently starts an empty retry. */
  resume(userId: string, lesson: string, revision: string): Promise<StoredSession | null>;
  get(id: string): Promise<StoredSession | null>;
  create(session: StoredSession): Promise<void>;
  insert(sessionId: string, result: StoredResult): Promise<void>;
  finish(sessionId: string, summary: JourneySummary): Promise<void>;
}
/** B1 must implement atomic rollback, owner/revision checks and consistent session->activity locks.
 * A callback-backed memory fixture is NOT evidence of Postgres durability or multi-connection locks. */
export interface JourneyRepository { transaction<T>(work: (tx: JourneyTransaction) => Promise<T>): Promise<T> }
