import assert from "node:assert/strict";
import {createRequire} from "node:module";
import fs from "node:fs";
import path from "node:path";
import {pathToFileURL} from "node:url";
const repo=path.resolve(process.argv[2]??".");process.chdir(repo);
// Next.js supplies this compile-time boundary. The Node-only test runner stubs the marker, not the application boundary.
const mod=createRequire(import.meta.url)("node:module");
mod.registerHooks({resolve(spec:string,context:unknown,next:(s:string,c:unknown)=>unknown){return spec==="server-only"?{url:"data:text/javascript,export{}",shortCircuit:true}:next(spec,context);}});
const load=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const {createSandbox}=await load("tests/fixtures/journey-sandbox.server.ts");
const {journeyHttp}=await load("lib/lesson-journey/http.server.ts");
const {PILOT_ACTIVITIES,PRIVATE_CATALOG_MARKER}=await load("lib/lesson-journey/pilots.server.ts");
const {validateJourney,journeySections}=await load("lib/lesson-journey/sections.ts");
const {positionKey,clearJourneyPositions,clearJourneyBrowserPositions}=await load("lib/lesson-journey/contracts.ts");
const {productionJourneyRepository,productionJourneyService,enabledJourneyForLesson}=await load("lib/lesson-journey/runtime.server.ts");
const {gradeAnswer}=await load("lib/exercises/grade.ts");
const {publicExercise}=await load("lib/lesson-journey/service.server.ts");
const slug="struktur-kalimat-2-subjek-dan-kata-kerja";
const revision=JSON.parse(fs.readFileSync(path.join(repo,"content/lesson-journeys",slug+".json"),"utf8")).revision;
let passed=0;async function test(name:string,fn:()=>void|Promise<void>){await fn();passed++;console.log(`ok - ${name}`);}
const request=(data:unknown)=>new Request("http://fixture.invalid/",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
await test("three reviewed-shaped configs cover all old sections and three original activities",async()=>{
  const s=await createSandbox();assert.equal(s.presentations.size,3);
  for(const [lesson,p] of s.presentations as Map<string,import("../lib/lesson-journey/contracts").JourneyPresentation>){
    const ids=PILOT_ACTIVITIES[lesson].map((a:{id:string})=>a.id);
    assert.equal(p.config.steps.filter(x=>x.kind==="activity").length,3);
    assert.equal(p.config.steps.filter(x=>x.kind==="reading").length,journeySections(s.bodies.get(lesson)).length);
    const altered=structuredClone(p.config);altered.steps.push(altered.steps[0]);assert.equal(validateJourney(altered,lesson,s.bodies.get(lesson),ids),null);
    assert.equal(validateJourney({...p.config,lessonSlug:"foreign"},lesson,s.bodies.get(lesson),ids),null);
    assert.equal(validateJourney({...p.config,revision:"stale"},lesson,s.bodies.get(lesson),ids),null);
    assert.ok(validateJourney({...p.config,revision:"pilot-r2-20261212"},lesson,s.bodies.get(lesson),ids));
    assert.ok(validateJourney({...p.config,revision:"b0-r1-20261208"},lesson,s.bodies.get(lesson),ids));
    assert.equal(validateJourney({...p.config,revision:"unreviewed-r2-20261212"},lesson,s.bodies.get(lesson),ids),null);
    const missing=structuredClone(p.config);missing.steps=missing.steps.filter(x=>x.kind!=="reading");assert.equal(validateJourney(missing,lesson,s.bodies.get(lesson),ids),null);
    assert.equal(validateJourney(p.config,lesson,s.bodies.get(lesson)+"\n## Pola kalimat dasar\nDuplicate",ids),null);
  }
});
await test("new sessions expose public prompts only and resume once across fixture clients",async()=>{
  const s=await createSandbox(),clients=[s.service(),s.service()];const sessions=await Promise.all(clients.map(c=>c.execute("session","a",{lessonSlug:slug,revision})));
  assert.equal(sessions[0].sessionId,sessions[1].sessionId);assert.equal(s.state.creates,1);
  const json=JSON.stringify(sessions[0]);assert.ok(!json.includes('"answer"'));assert.ok(!json.includes('"rationale"'));assert.ok(!json.includes('"explanation_id"'));assert.ok(!json.includes(PRIVATE_CATALOG_MARKER));assert.ok(!json.includes('"canonicalResponse"'));
  assert.equal(sessions[0].results.length,0);
});
await test("ownership, unpublished and retired revisions reject before writes",async()=>{
  const s=await createSandbox(),c=s.service(),sess=await c.execute("session","a",{lessonSlug:slug,revision});
  await assert.rejects(()=>c.execute("reveal","b",{sessionId:sess.sessionId,revision,activityId:"grammar-agreement"}),{status:404});
  await assert.rejects(()=>c.execute("reveal","a",{sessionId:sess.sessionId,revision,activityId:"reading-main"}),{status:404});
  await assert.rejects(()=>c.execute("finish","a",{sessionId:sess.sessionId,revision:"b0-r2-20261208"}),{status:409});
  s.retired.add(slug);await assert.rejects(()=>c.execute("finish","a",{sessionId:sess.sessionId,revision}),{status:409});s.retired.clear();s.unpublished.add(slug);
  await assert.rejects(()=>c.execute("session","a",{lessonSlug:slug,revision}),{status:404});assert.equal(s.state.inserts,0);
});
await test("malicious client authority fields and unsupported/invalid response shape are rejected",async()=>{
  const s=await createSandbox(),c=s.service(),sess=await c.execute("session","a",{lessonSlug:slug,revision});
  const base={sessionId:sess.sessionId,revision,activityId:"grammar-agreement",response:{choice:"My father works at home."}};
  for(const body of [{...base,userId:"b"},{...base,score:100},{...base,response:{...base.response,correct:true}},{...base,response:{order:[]}},{...base,response:{choice:"foreign"}}])await assert.rejects(()=>c.execute("answer","a",body),{status:400});
  assert.equal(s.state.inserts,0);
  const r=await journeyHttp(request({...base,response:{choice:"x".repeat(9000)}}),"answer","a",c);assert.equal(r.status,413);assert.equal(s.state.inserts,0);
});
await test("identical answer race stores once; different answer race conflicts",async()=>{
  const s=await createSandbox(),a=s.service(),b=s.service(),sess=await a.execute("session","a",{lessonSlug:slug,revision});
  const body={sessionId:sess.sessionId,revision,activityId:"grammar-agreement",response:{choice:"My father works at home."}};
  const [x,y]=await Promise.all([a.execute("answer","a",body),b.execute("answer","a",body)]);assert.deepEqual(x,y);assert.equal(s.state.inserts,1);assert.equal(x.grade.correct,true);
  await assert.rejects(()=>b.execute("answer","a",{...body,response:{choice:"My father work at home."}}),{status:409});
  const sess2=await a.execute("session","b",{lessonSlug:slug,revision});
  const races=await Promise.allSettled([a.execute("answer","b",{...body,sessionId:sess2.sessionId}),b.execute("answer","b",{...body,sessionId:sess2.sessionId,response:{choice:"My father work at home."}})]);
  assert.equal(races.filter(r=>r.status==="fulfilled").length,1);assert.equal(races.filter(r=>r.status==="rejected").length,1);
});
await test("answer vs reveal has one first operation; reveal never becomes independent",async()=>{
  const s=await createSandbox(),c=s.service(),sess=await c.execute("session","a",{lessonSlug:slug,revision});const body={sessionId:sess.sessionId,revision,activityId:"grammar-agreement"};
  await Promise.allSettled([c.execute("reveal","a",body),s.service().execute("answer","a",{...body,response:{choice:"My father works at home."}})]);
  const r=s.state.sessions.get(sess.sessionId).results[0];assert.equal(s.state.inserts,1);assert.equal(r.assisted,true);assert.equal(r.grade,null);
  await assert.rejects(()=>c.execute("answer","a",{...body,response:{choice:"My father works at home."}}),{code:"ALREADY_REVEALED"});
  assert.deepEqual(await c.execute("reveal","a",body),{activityId:r.activityId,operation:r.operation,assisted:true,grade:null,rationale:r.rationale});
});
await test("persist faults roll back; new fixture service replays retained state without extra insert",async()=>{
  const s=await createSandbox(),c=s.service(),sess=await c.execute("session","a",{lessonSlug:slug,revision});const body={sessionId:sess.sessionId,revision,activityId:"grammar-agreement",response:{choice:"My father works at home."}};
  s.state.failInsert=1;const r=await journeyHttp(request(body),"answer","a",c);assert.equal(r.status,503);assert.ok(!(await r.text()).includes("private"));assert.equal(s.state.sessions.get(sess.sessionId).results.length,0);
  const saved=await c.execute("answer","a",body),replayed=await s.service().execute("answer","a",body);assert.deepEqual(saved,replayed);assert.equal(s.state.inserts,1);
});
await test("finish is complete-only, idempotent and excludes assisted from correctness",async()=>{
  const s=await createSandbox(),c=s.service(),sess=await c.execute("session","a",{lessonSlug:slug,revision}),base={sessionId:sess.sessionId,revision};
  await assert.rejects(()=>c.execute("finish","a",base),{code:"INCOMPLETE"});
  await c.execute("answer","a",{...base,activityId:"grammar-agreement",response:{choice:"My father work at home."}});
  await c.execute("reveal","a",{...base,activityId:"grammar-be"});await c.execute("reveal","a",{...base,activityId:"grammar-final"});
  s.state.failFinish=1;await assert.rejects(()=>c.execute("finish","a",base));assert.equal(s.state.sessions.get(sess.sessionId).status,"active");
  const [x,y]=await Promise.all([c.execute("finish","a",base),s.service().execute("finish","a",base)]);assert.deepEqual(x,y);assert.deepEqual(x,{total:3,independent:1,correct:0,assisted:2});assert.equal(s.state.finishes,1);
  const refreshed=await s.service().execute("session","a",{lessonSlug:slug,revision});assert.equal(refreshed.sessionId,sess.sessionId);assert.equal(refreshed.status,"finished");assert.deepEqual(refreshed.summary,x);assert.equal(refreshed.results.length,3);assert.equal(s.state.creates,1);
});
await test("all four public types use the existing grader and original keys accept intended responses",()=>{
  const responses:Record<string,unknown>={"grammar-agreement":{choice:"My father works at home."},"grammar-be":{blanks:["am","are"]},"grammar-final":{order:["every","morning","She","makes","breakfast"]},"collocation-plan":{choice:"Let's make a plan."},"collocation-pairs":{pairs:{make:"a decision",do:"homework",take:"a break"}},"collocation-final":{blanks:["make","take"]},"reading-main":{choice:"Perpustakaan tutup pukul tiga pada Jumat karena perbaikan."},"reading-detail":{choice:"Kapan buku perlu dikembalikan."},"reading-final":{choice:"Kelompok belajar pindah daring minggu ini; jam mulai tetap pukul empat."}};
  for(const activities of Object.values(PILOT_ACTIVITIES) as {id:string;exercise:unknown}[][])for(const a of activities)assert.equal(gradeAnswer(a.exercise,responses[a.id]).correct,true,a.id);
});
await test("invalid cloze/order/match fields and unsupported catalog types cannot mutate",async()=>{
  const s=await createSandbox(),c=s.service(),g=await c.execute("session","a",{lessonSlug:slug,revision});
  const bad=[{activityId:"grammar-be",response:{blanks:["am"]}},{activityId:"grammar-be",response:{blanks:["am","are"],answer:true}},{activityId:"grammar-final",response:{order:["foreign","makes","breakfast","every","morning"]}}];
  for(const value of bad)await assert.rejects(()=>c.execute("answer","a",{sessionId:g.sessionId,revision,...value}),{status:400});
  const lesson="keluarga-kata-3-kolokasi-pasangan-alami",v=await c.execute("session","a",{lessonSlug:lesson,revision});
  for(const pairs of [{make:"a decision",do:"a decision",take:"a break"},{make:"a decision",do:"homework",foreign:"a break"}])await assert.rejects(()=>c.execute("answer","a",{sessionId:v.sessionId,revision,activityId:"collocation-pairs",response:{pairs}}),{status:400});
  assert.throws(()=>publicExercise({id:"bad",exercise:{type:"dictation",prompt:{text:"not public"}},rationales:{}}),{code:"UNSUPPORTED_TYPE"});assert.equal(s.state.inserts,0);
});
await test("failure after the fixture mutation rolls back insert and finish snapshots",async()=>{
  const s=await createSandbox(),c=s.service(),v=await c.execute("session","a",{lessonSlug:slug,revision}),base={sessionId:v.sessionId,revision};
  s.state.failAfterInsert=1;await assert.rejects(()=>c.execute("reveal","a",{...base,activityId:"grammar-agreement"}));assert.equal(s.state.sessions.get(v.sessionId).results.length,0);assert.equal(s.state.inserts,0);
  for(const activityId of ["grammar-agreement","grammar-be","grammar-final"])await c.execute("reveal","a",{...base,activityId});
  s.state.failAfterFinish=1;await assert.rejects(()=>c.execute("finish","a",base));assert.equal(s.state.sessions.get(v.sessionId).status,"active");assert.equal(s.state.finishes,0);
  const summary=await c.execute("finish","a",base);assert.equal(summary.assisted,3);assert.equal(summary.independent,0);assert.equal(s.state.finishes,1);
});
await test("answer-first/reveal-second race preserves the independent first answer",async()=>{
  const s=await createSandbox(),c=s.service(),v=await c.execute("session","a",{lessonSlug:slug,revision}),base={sessionId:v.sessionId,revision,activityId:"grammar-agreement"};
  const [answer,reveal]=await Promise.all([c.execute("answer","a",{...base,response:{choice:"My father works at home."}}),s.service().execute("reveal","a",base)]);
  assert.deepEqual(answer,reveal);assert.equal(answer.assisted,false);assert.equal(s.state.inserts,1);
});
await test("HTTP auth/no-store/malformed handling and dormant production repository",async()=>{
  const s=await createSandbox(),c=s.service();assert.equal((await journeyHttp(request({}),"session",null,c)).status,401);
  const r=await journeyHttp(new Request("http://fixture.invalid",{method:"POST",headers:{"Content-Type":"application/json"},body:"{"}),"session","a",c);assert.equal(r.status,400);assert.match(r.headers.get("cache-control"),/no-store/);
  assert.equal((await journeyHttp(request({}),"session","a",null)).status,503);assert.equal(productionJourneyRepository(),null);assert.equal(productionJourneyService(),null);assert.equal(await enabledJourneyForLesson(slug,""),null);
});
await test("position keys isolate identities/revisions and logout clears only journey data",()=>{
  assert.notEqual(positionKey("a",slug,revision),positionKey("b",slug,revision));assert.notEqual(positionKey("a",slug,revision),positionKey("a",slug,"other"));
  const data=new Map([[positionKey("a",slug,revision),"2"],["other-progress","keep"]]);clearJourneyPositions({get length(){return data.size;},key:(i:number)=>[...data.keys()][i],removeItem:(k:string)=>data.delete(k)});assert.equal(data.size,1);assert.equal(data.get("other-progress"),"keep");
  clearJourneyPositions({get length(){throw Error("storage unavailable");}});
  clearJourneyBrowserPositions(()=>{throw Error("storage getter denied");});
});
await test("configured runtime fails closed to full reading for missing migration/seed without memory persistence",async()=>{
  const oldUrl=process.env.NEXT_PUBLIC_SUPABASE_URL,oldKey=process.env.SUPABASE_SERVICE_ROLE_KEY,oldFetch=globalThis.fetch;
  const sandbox=await createSandbox();let calls=0;
  process.env.NEXT_PUBLIC_SUPABASE_URL="http://fixture.invalid";process.env.SUPABASE_SERVICE_ROLE_KEY="fixture-only-not-a-secret";
  try {
    for(const message of ["Could not find the function public.journey_resume_v1", "REVISION_UNAVAILABLE"]) {
      globalThis.fetch=async()=>{calls++;return Response.json({code:message.startsWith("Could")?"PGRST202":"P0001",message},{status:400});};
      const repository=productionJourneyRepository();assert.ok(repository&&"executeAtomic" in repository);
      assert.equal(await enabledJourneyForLesson(slug,sandbox.bodies.get(slug),"11111111-1111-4111-8111-111111111111"),null);
    }
    assert.equal(calls,2);
  }finally{
    globalThis.fetch=oldFetch;
    if(oldUrl===undefined)delete process.env.NEXT_PUBLIC_SUPABASE_URL;else process.env.NEXT_PUBLIC_SUPABASE_URL=oldUrl;
    if(oldKey===undefined)delete process.env.SUPABASE_SERVICE_ROLE_KEY;else process.env.SUPABASE_SERVICE_ROLE_KEY=oldKey;
  }
});
await test("no pilot evidence/completion paths and no private imports in client graph",()=>{
  const client=fs.readFileSync(path.join(repo,"components/study/LessonJourney.tsx"),"utf8"),service=fs.readFileSync(path.join(repo,"lib/lesson-journey/service.server.ts"),"utf8");
  assert.ok(!client.includes("pilots.server"));assert.ok(!client.includes("ExerciseRunner"));assert.ok(!service.includes("recordEvidence"));assert.ok(!service.includes("lesson_progress"));
  for(const file of fs.readdirSync(path.join(repo,"content/lesson-journeys"))){const data=fs.readFileSync(path.join(repo,"content/lesson-journeys",file),"utf8");assert.ok(!/"(?:answer|correct|rationale|explanation_id)"/.test(data));}
});
console.log(`${passed} journey scenarios passed; memory fixture only, NOT durable/Postgres multi-connection verification`);
