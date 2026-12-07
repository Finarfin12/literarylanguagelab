// Actual route and projection; only auth/provider/Supabase transport are fixtures.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
const state={user:"10000000-0000-4000-8000-000000000001" as string|null,session:null as unknown,calls:0,malformed:false,rpcs:[] as string[],failure:null as string|null,profileLevel:"A2"};
Reflect.set(globalThis,"__placementAdvisoryRoute",state);
const data=(s:string)=>"data:text/javascript;base64,"+Buffer.from(s).toString("base64");
const next=data('export class NextResponse extends Response{static json(b,i){return new NextResponse(JSON.stringify(b),i)}}');
const mocks=data(`
 const s=globalThis.__placementAdvisoryRoute;
 export async function createClient(){return {auth:{async getUser(){return {data:{user:s.user?{id:s.user}:null}}}},from(){return {select(){return this},eq(){return this},async maybeSingle(){return {data:{cefr_level:s.profileLevel}}}}}}}
 export async function checkRateLimit(){return null}
 export async function recordLevelChange(){}
 export async function generatePlacementQuestion(){s.calls++;return s.malformed?{}:{question:"Choose.",options:["A. one","B. two","C. three","D. four"],correct:"A",explanation_id:"Explain after answer.",passage:"Read.",audio_text:"Listen.",extra:"secret"}}
 export function getServiceClient(){return {
  from(){let filters={};return {select(){return this},eq(k,v){filters[k]=v;return this},async maybeSingle(){return {data:s.session&&s.session.id===filters.id&&s.session.user_id===filters.user_id?structuredClone(s.session):null}}}},
  async rpc(name,p){s.rpcs.push(name);if(s.failure===name)return {error:{message:'missing function or database failure'}};if(name==='placement_choose_level_v1'){s.profileLevel=p.p_level;return {data:{level:p.p_level}}}if(name==='placement_begin'){s.session??={id:'20000000-0000-4000-8000-000000000001',user_id:s.user,state:{questions:[],answers:[]},version:0,status:'open',expires_at:new Date(Date.now()+3600000).toISOString(),result:null};return {data:structuredClone(s.session)}}
   if(s.session.version!==p.p_version)return {error:{message:'placement_conflict'}};
   if(p.p_state)s.session.state=structuredClone(p.p_state);s.session.version++;if(p.p_result){s.session.result=p.p_result;s.session.status='submitted'}return {data:structuredClone(s.session)}
  }
 }}
`);
function compile(file:string,replacements:Record<string,string>={}){let code=ts.transpileModule(fs.readFileSync(path.resolve(file),"utf8"),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;for(const[from,to]of Object.entries(replacements))code=code.replaceAll(JSON.stringify(from),JSON.stringify(to));return data(code)}
const route=await import(compile("app/api/placement-test/route.ts",{"next/server":next,"@/lib/placement":mocks,"@/lib/skill-evidence":mocks,"@/utils/supabase/server":mocks,"@/lib/ai/admin-client":mocks,"@/lib/rate-limit":mocks,"@/lib/placement-session":compile("lib/placement-session.ts")}));
const post=(body:unknown)=>route.POST(new Request("http://local/api/placement-test",{method:"POST",body:JSON.stringify(body)}));
state.user=null;assert.equal((await post({action:"start"})).status,401);state.user="10000000-0000-4000-8000-000000000001";
for(const body of [{action:"generate",section:"reading"},{action:"finalize",scores:{}},{action:"start",lastLevel:"C2"},{action:"__proto__"}])assert.equal((await post(body)).status,400);
const start=await (await post({action:"start"})).json();const id=start.sessionId;
assert.equal(start.feedback,null);assert.equal(start.index,0);assert.ok(!("correct" in start.question));assert.ok(!("explanation_id" in start.question));assert.ok(!JSON.stringify(start).includes("secret"));
await post({action:"start"});assert.equal(state.calls,1);assert.deepEqual((await (await post({action:"resume",sessionId:id})).json()).question,start.question);
state.user="10000000-0000-4000-8000-000000000002";assert.equal((await post({action:"resume",sessionId:id})).status,404);state.user="10000000-0000-4000-8000-000000000001";
assert.equal((await post({action:"answer",sessionId:id,index:0,option:"E"})).status,400);assert.equal((await post({action:"answer",sessionId:id,index:1,option:"A"})).status,409);assert.equal((await post({action:"submit",sessionId:id})).status,409);
const answer=await (await post({action:"answer",sessionId:id,index:0,option:"A"})).json();assert.equal(answer.feedback.correct,"A");assert.equal((await post({action:"answer",sessionId:id,index:0,option:"B"})).status,409);
state.malformed=true;assert.equal((await post({action:"next",sessionId:id})).status,502);state.malformed=false;const second=await (await post({action:"next",sessionId:id})).json();assert.equal(second.index,1);assert.equal(second.feedback,null);assert.ok(!("correct"in second.question));

for(let i=1;i<10;i++){if(i>1)assert.equal((await post({action:'next',sessionId:id})).status,200);assert.equal((await post({action:'answer',sessionId:id,index:i,option:'A'})).status,200)}
state.failure='placement_submit_advisory_v1';assert.equal((await post({action:'submit',sessionId:id})).status,503);assert.equal((state.session as {status:string}).status,'open');state.failure=null;
const submitted=await (await post({action:'submit',sessionId:id})).json();assert.equal(submitted.result.resultVersion,'placement-advisory-v1');assert.equal(submitted.profileLevel,'A2');assert.equal(state.profileLevel,'A2');
const calls=state.rpcs.length;assert.deepEqual((await (await post({action:'submit',sessionId:id})).json()).result,submitted.result);assert.equal(state.rpcs.length,calls);assert.equal((await (await post({action:'profile'})).json()).profileLevel,'A2');
assert.equal((await post({action:'set_level',level:'Z9'})).status,400);state.failure='placement_choose_level_v1';assert.equal((await post({action:'set_level',level:'B1'})).status,503);assert.equal(state.profileLevel,'A2');state.failure=null;assert.equal((await (await post({action:'set_level',level:'B1'})).json()).level,'B1');assert.equal(state.profileLevel,'B1');
const saved=state.session as {result:Record<string,unknown>};delete saved.result.resultVersion;const oldResult=await (await post({action:'resume',sessionId:id})).json();assert.equal(oldResult.profileLevel,'B1');assert.equal(oldResult.result.resultVersion,undefined);assert.equal(state.profileLevel,'B1');
Reflect.deleteProperty(globalThis,'__placementAdvisoryRoute');
console.log('LULUS advisory RPC selection, fail-closed migration, profile display, replay, explicit manual errors, historic result and R1a contract.');
