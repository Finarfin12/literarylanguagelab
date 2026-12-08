import "server-only";
import type { JourneyRepository } from "./repository.server";
import type { createJourneyService } from "./service.server";
import type { JourneyPresentation } from "./contracts";

// B0 deliberately has NO production repository. Never silently fall back to memory.
// B1 must wire a reviewed transactional repository; rollout additionally needs published/CEFR checks.
export function productionJourneyRepository(): JourneyRepository | null { return null; }
export function productionJourneyService(): ReturnType<typeof createJourneyService> | null { return null; }
export function enabledJourneyForLesson(lesson: string, body: string): JourneyPresentation | null { void lesson; void body; return null; }
