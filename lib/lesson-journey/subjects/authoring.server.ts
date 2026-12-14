import "server-only";
import { validateExerciseDraft } from "../../exercises/grade.ts";
import type { PrivateActivity } from "../pilots.server";

export type Check = readonly [question:string, correct:string, distractor1:string, distractor2:string, explanation:string];
export interface AuthoredLesson {
  situation:string;
  after:readonly [string,string];
  checks:readonly [Check,Check,Check];
  reviewNote:string;
}
export function authoredActivities(lesson:string, authored:AuthoredLesson):PrivateActivity[] {
  return authored.checks.map(([question,correct,wrong1,wrong2,explanation],i)=>{
    // Posisi jawaban benar bergilir; grader tetap memakai nilai, bukan indeks.
    const options=[correct,wrong1,wrong2];for(let n=0;n<(i+lesson.length)%3;n++)options.push(options.shift()!);
    const result=validateExerciseDraft({type:"mcq",cefr_level:"B1",topic_slug:null,unit_slug:null,tags:[],prompt:{question,options},answer:{correct},explanation_id:explanation});
    if(!result.ok)throw Error(`${lesson}: ${result.error}`);
    return {id:`checkpoint-${i+1}`,exercise:result.value,rationales:Object.fromEntries(options.map(o=>[o,`${o===correct?"Tepat.":"Periksa kembali keputusan ini."} ${explanation}`]))};
  });
}
