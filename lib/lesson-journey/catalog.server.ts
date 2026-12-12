import "server-only";
import fs from "node:fs";
import path from "node:path";
import { validateJourney } from "./sections.ts";
import { PILOT_ACTIVITIES, keyVersion } from "./pilots.server.ts";
import type { JourneyRevision } from "./service.server";
export function isPilotLesson(lesson: string): boolean {
  return Object.hasOwn(PILOT_ACTIVITIES, lesson);
}
export function loadPilotPresentation(lesson: string, body: string) {
  if (!Object.hasOwn(PILOT_ACTIVITIES,lesson)) return null;
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(),"content/lesson-journeys",lesson+".json"),"utf8"));
    return validateJourney(raw,lesson,body,PILOT_ACTIVITIES[lesson].map(a=>a.id));
  } catch { return null; }
}
export function loadPilotRevision(lesson: string, version: string, body: string): JourneyRevision | null {
  const p = loadPilotPresentation(lesson,body);
  return p && p.config.revision === version ? {config:p.config,keyVersion:keyVersion(lesson,p.config),retired:false,activities:PILOT_ACTIVITIES[lesson]} : null;
}
