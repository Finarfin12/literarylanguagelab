import assert from "node:assert/strict";
import type {SessionQuestion} from "../lib/placement-session";
import {setup} from "./helpers/setup.mts";
const {load}=await setup(process.argv[2]);const p=await load("lib/placement-session.ts");
const q={question:"Choose.",options:["A. one","B. two","C. three","D. four"],correct:"A",explanation_id:"Explanation.",passage:"Read this.",audio_text:"Listen to this."};
for(const bad of [null,{}, {...q,correct:"A and B"},{...q,options:["one","two"]},{...q,explanation_id:""},{...q,options:["one","one","two","three"]}])assert.throws(()=>p.validPlacementQuestion(bad,"reading"));
assert.throws(()=>p.validPlacementQuestion({...q,passage:""},"reading"));assert.throws(()=>p.validPlacementQuestion({...q,audio_text:""},"listening"));
const state={questions:[] as SessionQuestion[],answers:[] as string[]};
assert.equal(p.nextPlacementLevel(state),"B1");assert.throws(()=>p.evaluatePlacement(state));
for(let i=0;i<10;i++){const section=p.PLACEMENT_ORDER[i],level=p.nextPlacementLevel(state);state.questions.push({...p.validPlacementQuestion({...q,untrusted:"secret"},section),section,index:i,level});
 const view=p.publicPlacement({id:"x",state,expires_at:"later",result:null});assert.equal(view.feedback,null);assert.ok(!JSON.stringify(view).includes('explanation_id'));assert.ok(!JSON.stringify(view.question).includes('correct'));assert.ok(!JSON.stringify(view).includes('untrusted'));
 state.answers.push("A");assert.equal(p.publicPlacement({id:"x",state,result:null}).feedback.correct,"A");}
const result=p.evaluatePlacement(state);assert.equal(result.estimated,true);assert.equal(result.scores.total,100);assert.equal(result.finalLevel,"C2");
const wrong={questions:state.questions,answers:Array(10).fill("D")};assert.equal(p.evaluatePlacement(wrong).scores.total,0);assert.equal(p.evaluatePlacement(wrong).finalLevel,result.finalLevel); // Preserve legacy last-level rule; R1b must address validity.
console.log("LULUS malformed questions, allowlist/no keys before answer, adaptive bounds, server tally and legacy result semantics.");
