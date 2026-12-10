import "server-only";
import type { CallbackJourneyRepository, JourneyTransaction, StoredSession } from "../../lib/lesson-journey/repository.server";
export function memoryState() { return { sessions:new Map<string,StoredSession>(), queue:Promise.resolve(), failInsert:0,failFinish:0,failAfterInsert:0,failAfterFinish:0,creates:0,inserts:0,finishes:0 }; }
export type MemoryState=ReturnType<typeof memoryState>;
/** Synthetic transaction fixture only: one JS queue, no disk, database or multi-connection proof. */
export function memoryRepository(state:MemoryState):CallbackJourneyRepository {
  return {async transaction<T>(work:(tx:JourneyTransaction)=>Promise<T>) {
    const previous=state.queue; let release=()=>{};state.queue=new Promise<void>(resolve=>{release=resolve;});await previous;
    const sessions=structuredClone(state.sessions);let creates=0,inserts=0,finishes=0;
    const tx:JourneyTransaction={
      async resume(user,lesson,revision){const matches=[...sessions.values()].filter(s=>s.userId===user&&s.lessonSlug===lesson&&s.revision===revision);return matches.find(s=>s.status==="active")??matches.at(-1)??null;},
      async get(id){return sessions.get(id)??null;},
      async create(s){if([...sessions.values()].some(x=>x.userId===s.userId&&x.lessonSlug===s.lessonSlug&&x.revision===s.revision&&x.status==="active"))throw Error("duplicate active");sessions.set(s.id,structuredClone(s));creates++;},
      async insert(id,result){if(state.failInsert-- >0)throw Error("fixture private insert failure");const s=sessions.get(id);if(!s||s.results.some(r=>r.activityId===result.activityId))throw Error("unique result");s.results.push(structuredClone(result));inserts++;if(state.failAfterInsert-- >0)throw Error("fixture failure after mutation");},
      async finish(id,summary){if(state.failFinish-- >0)throw Error("fixture private finish failure");const s=sessions.get(id);if(!s)throw Error("missing");s.status="finished";s.summary=structuredClone(summary);finishes++;if(state.failAfterFinish-- >0)throw Error("fixture failure after finish mutation");},
    };
    try{const result=await work(tx);state.sessions=sessions;state.creates+=creates;state.inserts+=inserts;state.finishes+=finishes;return structuredClone(result);}finally{release();}
  }};
}
