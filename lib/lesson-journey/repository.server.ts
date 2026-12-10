import "server-only";
import type { ActivityResult, JourneySummary, JourneyOperation, PublicJourneySession } from "./contracts";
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
export interface CallbackJourneyRepository { transaction<T>(work: (tx: JourneyTransaction) => Promise<T>): Promise<T> }
/** One reviewed RPC per write. Never wrap independent HTTP CRUD calls in a fake transaction. */
export interface AtomicJourneyRepository {
  executeAtomic(operation: JourneyOperation, userId: string, request: Record<string, unknown>): Promise<PublicJourneySession | ActivityResult | JourneySummary>;
}
export type JourneyRepository = CallbackJourneyRepository | AtomicJourneyRepository;
