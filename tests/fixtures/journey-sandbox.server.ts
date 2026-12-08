import "server-only";
import path from "node:path";
import {loadModules} from "../../scripts/lib/load-modules.mjs";
import {createJourneyService} from "../../lib/lesson-journey/service.server.ts";
import {loadPilotPresentation,loadPilotRevision} from "../../lib/lesson-journey/catalog.server.ts";
import {PILOT_ACTIVITIES} from "../../lib/lesson-journey/pilots.server.ts";
import {memoryRepository,memoryState} from "./journey-memory.server.ts";
import type {JourneyPresentation} from "../../lib/lesson-journey/contracts";
export async function createSandbox(){
  const loaded=loadModules(path.join(process.cwd(),"content/modules"));
  const bodies=new Map<string,string>(),presentations=new Map<string,JourneyPresentation>();
  for(const subject of loaded.subjects)for(const row of subject.lessons){if(!Object.hasOwn(PILOT_ACTIVITIES,row.lesson.slug))continue;bodies.set(row.lesson.slug,row.lesson.body_md);const p=loadPilotPresentation(row.lesson.slug,row.lesson.body_md);if(!p)throw Error("invalid pilot config");presentations.set(row.lesson.slug,p);}
  const state=memoryState(),retired=new Set<string>(),unpublished=new Set<string>();
  const service=()=>createJourneyService({repository:memoryRepository(state),revision:(lesson,version)=>{const r=loadPilotRevision(lesson,version,bodies.get(lesson)??"");return r?{...r,retired:retired.has(lesson)}:null;},isPublished:async lesson=>bodies.has(lesson)&&!unpublished.has(lesson)});
  return {state,retired,unpublished,bodies,presentations,service};
}
