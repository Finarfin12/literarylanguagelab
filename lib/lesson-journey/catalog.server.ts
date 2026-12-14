import "server-only";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { JOURNEY_BODY_SHA256 } from "./body-hashes.server.ts";
import { validateJourney } from "./sections.ts";
import { JOURNEY_ACTIVITIES, journeyKeyVersion } from "./registry.server.ts";
import type { JourneyRevision } from "./service.server";
export function isJourneyLesson(lesson: string): boolean {
  return Object.hasOwn(JOURNEY_ACTIVITIES, lesson);
}
export function loadJourneyPresentation(lesson: string, body: string) {
  if (!Object.hasOwn(JOURNEY_ACTIVITIES,lesson)) return null;
  if(createHash("sha256").update(body).digest("hex")!==JOURNEY_BODY_SHA256[lesson])return null;
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(),"content/lesson-journeys",lesson+".json"),"utf8"));
    return validateJourney(raw,lesson,body,JOURNEY_ACTIVITIES[lesson].map(a=>a.id));
  } catch { return null; }
}
export function loadJourneyRevision(lesson: string, version: string, body: string): JourneyRevision | null {
  const p = loadJourneyPresentation(lesson,body);
  return p && p.config.revision === version ? {config:p.config,keyVersion:journeyKeyVersion(lesson,p.config),retired:false,activities:JOURNEY_ACTIVITIES[lesson]} : null;
}

// Kompatibilitas skrip validasi tiga revisi pilot.
export const isPilotLesson=isJourneyLesson;
export const loadPilotPresentation=loadJourneyPresentation;
export const loadPilotRevision=loadJourneyRevision;
