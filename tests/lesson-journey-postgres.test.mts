import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import type {Client as PgClient} from 'pg';
const require=createRequire(import.meta.url);
const repo=path.resolve(process.argv[2]??'.');process.chdir(repo);
const url=process.env.JOURNEY_TEST_DATABASE_URL;
if(!url){console.log('SKIP real PostgreSQL integration: JOURNEY_TEST_DATABASE_URL required (localhost only)');process.exit(0);}
const endpoint=new URL(url);
if(!['127.0.0.1','localhost','[::1]'].includes(endpoint.hostname))throw Error('Localhost fixture only');
require('node:module').registerHooks({resolve(s:string,c:unknown,next:(s:string,c:unknown)=>unknown){return s==='server-only'?{url:'data:text/javascript,export{}',shortCircuit:true}:next(s,c);}});
const load=(p:string)=>import(pathToFileURL(path.join(repo,p)).href);
const {Client}=require('pg');
const {seedPilot,pilotArtifacts}=await load('scripts/seed-lesson-journey-pilot.mjs');
const {postgresJourneyRepository}=await load('lib/lesson-journey/postgres-repository.server.ts');
const {createJourneyService}=await load('lib/lesson-journey/service.server.ts');
const {journeyHttp}=await load('lib/lesson-journey/http.server.ts');
const evidence=path.resolve(process.env.JOURNEY_EVIDENCE_DIR??'.journey-b1-evidence');fs.mkdirSync(evidence,{recursive:true});
const write=(name:string,value:unknown)=>fs.writeFileSync(path.join(evidence,name),JSON.stringify(value,null,2));
const db='journey_b1_'+Date.now();endpoint.pathname='/postgres';
const admin:PgClient=new Client({connectionString:endpoint.href});await admin.connect();
await admin.query('CREATE DATABASE '+db);endpoint.pathname='/'+db;
const owner:PgClient=new Client({connectionString:endpoint.href});await owner.connect();
const one:PgClient=new Client({connectionString:endpoint.href}),two:PgClient=new Client({connectionString:endpoint.href});
const checks:{name:string;status:string}[]=[];
async function test(name:string,fn:()=>Promise<void>){await fn();checks.push({name,status:'PASS'});console.log('PASS '+name);}
const sigs:Record<string,string[]>={journey_readiness_v1:['p_user','p_lesson','p_revision'],journey_resume_v1:['p_user','p_lesson','p_revision'],journey_private_revision_v1:['p_user','p_session','p_revision'],journey_record_v1:['p_user','p_session','p_revision','p_key_version','p_activity','p_operation','p_response','p_evaluation'],journey_finish_v1:['p_user','p_session','p_revision']};
function transport(client:PgClient) {
  let queue=Promise.resolve();let hook:(()=>Promise<void>)|null=null;
  return {beforeCommit(fn:(()=>Promise<void>)|null){hook=fn;},async call(name:string,params:Record<string,unknown>){
    if(!Object.hasOwn(sigs,name))throw Error('Unreviewed RPC');
    const previous=queue;let release=()=>{};queue=new Promise<void>(r=>{release=r;});await previous;
    try {
      await client.query('BEGIN; SET LOCAL ROLE service_role');
      const keys=sigs[name], args=keys.map(k=>params[k]??null);
      const result=await client.query(`SELECT public.${name}(${keys.map((_,i)=>'$'+(i+1)).join(',')}) AS value`,args);
      if(hook && (name==='journey_record_v1'||name==='journey_finish_v1'))await hook();
      await client.query('COMMIT');return result.rows[0].value;
    } catch(error){await client.query('ROLLBACK');throw error;}
    finally{release();}
  }};
}
const t1=transport(one),t2=transport(two);
const svc=(t:ReturnType<typeof transport>)=>createJourneyService({repository:postgresJourneyRepository(t),revision:()=>null,isPublished:async()=>false});
const a=svc(t1),b=svc(t2);
const artifacts=pilotArtifacts(),slug=artifacts[0].lesson_slug,revision=artifacts[0].revision;
const users=Array.from({length:45},()=>randomUUID());let userIndex=0;
const actor=()=>users[userIndex++];
const start=(service:ReturnType<typeof svc>,user:string,lesson=slug)=>service.execute('session',user,{lessonSlug:lesson,revision});
const base=(s:{sessionId:string})=>({sessionId:s.sessionId,revision});
const answer=(s:{sessionId:string},choice='My father works at home.')=>({...base(s),activityId:'grammar-agreement',response:{choice}});
const query=(sql:string,args?:unknown[])=>owner.query(sql,args);
const countResults=async(id:string)=>Number((await query('SELECT count(*) AS n FROM public.journey_activity_results WHERE session_id=$1',[id])).rows[0].n);
const request=(body:unknown)=>new Request('http://fixture.invalid',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
const fingerprint=async()=>{
  const output:Record<string,unknown>={};
  for(const table of ['exercises','skill_evidence','grammar_review','profiles','lesson_progress']) {
    const data=(await query(`SELECT jsonb_agg(to_jsonb(t) ORDER BY id) AS rows FROM public.${table} t`)).rows[0].rows;
    const schema=(await query("SELECT a.attname,format_type(a.atttypid,a.atttypmod) AS type,a.attnotnull FROM pg_attribute a WHERE a.attrelid=$1::regclass AND a.attnum>0 AND NOT a.attisdropped ORDER BY a.attnum",['public.'+table])).rows;
    const policies=(await query('SELECT * FROM pg_policies WHERE schemaname=$1 AND tablename=$2 ORDER BY policyname',['public',table])).rows;
    const metadata=(await query('SELECT relacl::text,relrowsecurity,relforcerowsecurity,pg_get_userbyid(relowner) owner FROM pg_class WHERE oid=$1::regclass',['public.'+table])).rows;
    const indexes=(await query('SELECT indexname,indexdef FROM pg_indexes WHERE schemaname=$1 AND tablename=$2 ORDER BY indexname',['public',table])).rows;
    const constraints=(await query('SELECT conname,pg_get_constraintdef(oid) definition FROM pg_constraint WHERE conrelid=$1::regclass ORDER BY conname',['public.'+table])).rows;
    const triggers=(await query('SELECT tgname,pg_get_triggerdef(oid) definition FROM pg_trigger WHERE tgrelid=$1::regclass AND NOT tgisinternal ORDER BY tgname',['public.'+table])).rows;
    output[table]={rows:data.length,hash:createHash('sha256').update(JSON.stringify({data,schema,policies,metadata,indexes,constraints,triggers})).digest('hex')};
  }return output;
};
let cleanup:unknown=null;
try {
  const setup=fs.readFileSync('tests/sql/journey/setup.sql','utf8').replace(/CREATE ROLE (\w+) (.*?);/g,(_,role,attrs)=>`DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='${role}') THEN CREATE ROLE ${role} ${attrs}; END IF; END $$;`);
  await query(setup);
  for(let i=0;i<users.length;i++){
    await query('INSERT INTO auth.users VALUES($1,$2)',[users[i],`journey-b1-${i}@example.test`]);
    await query('INSERT INTO public.profiles(id,role) VALUES($1,$2)',[users[i],i===44?'banned':'learner']);
  }
  for(const art of artifacts)await query("INSERT INTO public.study_lessons(slug,status) VALUES($1,'published')",[art.lesson_slug]);
  const before=await fingerprint();
  await query(fs.readFileSync('supabase/migrations/0040_lesson_journey_pilot.sql','utf8'));
  await query(fs.readFileSync('supabase/migrations/0041_journey_readiness.sql','utf8')); 
  await one.connect();await two.connect();
  const pids=[(await one.query('SELECT pg_backend_pid() pid')).rows[0].pid,(await two.query('SELECT pg_backend_pid() pid')).rows[0].pid];
  assert.notEqual(pids[0],pids[1]);write('connections.json',{database:db,pids,independent:true});
  await test('AC5 dry-run creates zero revisions; exact 3/9 seed and idempotency',async()=>{
    const dry=await seedPilot(owner,{dryRun:true});assert.equal((await query('SELECT count(*) FROM journey_private.revisions')).rows[0].count,'0');
    const seeded=await seedPilot(owner);const replay=await seedPilot(owner);assert.ok(replay.plan.every((p:{action:string})=>p.action==='unchanged'));
    assert.equal((await query('SELECT count(*) FROM journey_private.activity_keys')).rows[0].count,'9');write('seed-readback.json',{dry,seeded,replay});
  });
  await test('readiness is STABLE, minimal, actor-bound and session-write-free',async()=>{
    const user=actor();const count=async()=>(await query('SELECT (SELECT count(*) FROM public.journey_sessions) sessions,(SELECT count(*) FROM public.journey_activity_results) results')).rows[0];
    const before=await count();
    for(let i=0;i<4;i++){const r=await t1.call('journey_readiness_v1',{p_user:user,p_lesson:slug,p_revision:revision});assert.deepEqual(Object.keys(r).sort(),['keyVersion','revision']);assert.equal(r.keyVersion,artifacts[0].key_version);}
    assert.deepEqual(await count(),before);
    const r=(await query("SELECT provolatile FROM pg_proc WHERE oid='public.journey_readiness_v1(uuid,text,text)'::regprocedure")).rows[0];assert.equal(r.provolatile,'s');
    for(const user of [randomUUID(),users[44]])await assert.rejects(()=>t1.call('journey_readiness_v1',{p_user:user,p_lesson:slug,p_revision:revision}),{message:'UNAUTHORIZED'});
    for(const role of ['anon','authenticated']){await query('BEGIN; SET LOCAL ROLE '+role);await assert.rejects(()=>query('SELECT public.journey_readiness_v1(null,null,null)'),{code:'42501'});await query('ROLLBACK');}
  });
  await test('AC2 exact owner/search_path/ACL/RLS/default privilege catalog',async()=>{
    const functions=(await query(`SELECT n.nspname schema,p.proname name,pg_get_function_identity_arguments(p.oid) args,
      pg_get_userbyid(p.proowner) owner,p.prosecdef,p.proconfig,p.proacl::text acl,
      has_function_privilege('anon',p.oid,'EXECUTE') anon_execute,
      has_function_privilege('authenticated',p.oid,'EXECUTE') authenticated_execute,
      has_function_privilege('service_role',p.oid,'EXECUTE') service_execute,
      md5(pg_get_functiondef(p.oid)) definition_hash
      FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
      WHERE (n.nspname='public' AND p.proname LIKE 'journey_%_v1') OR n.nspname='journey_private' ORDER BY schema,name`)).rows;
    const tables=(await query(`SELECT n.nspname schema,c.relname name,c.relrowsecurity rls,c.relacl::text acl,
      has_table_privilege('anon',c.oid,'SELECT') anon_select,has_table_privilege('authenticated',c.oid,'SELECT') authenticated_select,
      has_table_privilege('authenticated',c.oid,'INSERT,UPDATE,DELETE') authenticated_write,
      has_table_privilege('service_role',c.oid,'SELECT,INSERT,UPDATE,DELETE') service_direct
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind='r' AND (n.nspname='journey_private' OR c.relname IN('journey_sessions','journey_activity_results')) ORDER BY schema,name`)).rows;
    const schemas=(await query("SELECT nspname,has_schema_privilege('anon',oid,'USAGE') anon_usage,has_schema_privilege('authenticated',oid,'USAGE') authenticated_usage,has_schema_privilege('service_role',oid,'USAGE') service_usage FROM pg_namespace WHERE nspname='journey_private'")).rows;
    const defaults=(await query('SELECT pg_get_userbyid(defaclrole) owner,defaclnamespace::regnamespace::text schema,defaclobjtype,defaclacl::text acl FROM pg_default_acl ORDER BY 1,2,3')).rows;
    const policies=(await query("SELECT schemaname,tablename,policyname,roles,cmd,qual,with_check FROM pg_policies WHERE tablename IN ('journey_sessions','journey_activity_results') ORDER BY tablename")).rows;
    const mismatches:string[]=[];
    if(functions.length!==7)mismatches.push('function count');
    for(const f of functions)if(f.anon_execute||f.authenticated_execute||f.service_execute!==(f.schema==='public')||!f.prosecdef||!f.proconfig.includes('search_path=pg_catalog')||f.owner!=='postgres')mismatches.push(f.name);
    for(const t of tables)if(!t.rls||t.anon_select||t.authenticated_write||t.service_direct||t.authenticated_select!==(t.schema==='public'))mismatches.push(t.name);
    if(schemas.some(r=>r.anon_usage||r.authenticated_usage||r.service_usage))mismatches.push('private schema usage');
    if(policies.length!==2||policies.some(r=>r.cmd!=='SELECT'))mismatches.push('RLS policies');
    write('privilege-readback.json',{mismatches,functions,tables,schemas,defaults,policies,
      exposedSchemas:{status:'NOTRUN',reason:'Standalone PostgreSQL has no PostgREST; production exposed schemas deferred to C1'}});
    assert.deepEqual(mismatches,[]);
  });
  await test('AC2 actual denied RPC/private SELECT/direct writes and owner-only RLS',async()=>{
    const user=actor(),s=await start(a,user);
    await a.execute('answer',user,answer(s));
    for(const role of ['anon','authenticated']) {
      for(const sql of ["SELECT * FROM journey_private.activity_keys","SELECT public.journey_resume_v1(null,null,null)","INSERT INTO public.journey_sessions DEFAULT VALUES","UPDATE public.journey_sessions SET status='active'","DELETE FROM public.journey_activity_results"]){
        await query('BEGIN; SET LOCAL ROLE '+role);await assert.rejects(()=>query(sql),{code:'42501'});await query('ROLLBACK');
      }
    }
    await query('BEGIN; SET LOCAL ROLE authenticated');await query("SELECT set_config('request.jwt.claim.sub',$1,true)",[user]);
    assert.equal((await query('SELECT id FROM public.journey_sessions')).rows.length,1);
    assert.equal((await query('SELECT activity_id FROM public.journey_activity_results')).rows.length,1);await query('ROLLBACK');
    await query('BEGIN; SET LOCAL ROLE authenticated');await query("SELECT set_config('request.jwt.claim.sub',$1,true)",[actor()]);
    assert.equal((await query('SELECT id FROM public.journey_sessions')).rows.length,0);
    assert.equal((await query('SELECT activity_id FROM public.journey_activity_results')).rows.length,0);await query('ROLLBACK');
    assert.ok(s.sessionId);
  });
  await test('AC3 concurrent resume returns the single server-selected winning UUID',async()=>{
    const user=actor(),[x,y]=await Promise.all([start(a,user),start(b,user)]);assert.equal(x.sessionId,y.sessionId);
    assert.equal((await query('SELECT count(*) FROM public.journey_sessions WHERE user_id=$1',[user])).rows[0].count,'1');
  });
  await test('AC3 same answer real overlap => one row and byte-equal public result',async()=>{
    const user=actor(),s=await start(a,user);let unlock=()=>{},locked=()=>{};
    const ready=new Promise<void>(r=>{locked=r;}),hold=new Promise<void>(r=>{unlock=r;});
    t1.beforeCommit(async()=>{locked();await hold;});const first=a.execute('answer',user,answer(s));await ready;
    const second=b.execute('answer',user,answer(s));
    // Confirm connection 2 is waiting on PostgreSQL's actual transaction lock, not a JS queue.
    for(let i=0;i<100;i++) {const waiting=(await query("SELECT wait_event_type FROM pg_stat_activity WHERE pid=$1",[pids[1]])).rows[0]?.wait_event_type;if(waiting==='Lock')break;await new Promise(r=>setTimeout(r,10));if(i===99)throw Error('No actual lock overlap');}
    unlock();const [x,y]=await Promise.all([first,second]);t1.beforeCommit(null);assert.deepEqual(x,y);assert.equal(await countResults(s.sessionId),1);
  });
  await test('AC3 different answer race => exactly one success and one 409 ANSWER_CONFLICT',async()=>{
    const user=actor(),s=await start(a,user),results=await Promise.allSettled([a.execute('answer',user,answer(s)),b.execute('answer',user,answer(s,'My father work at home.'))]);
    assert.equal(results.filter(r=>r.status==='fulfilled').length,1);const rejected=results.find(r=>r.status==='rejected') as PromiseRejectedResult;
    assert.equal(rejected.reason.status,409);assert.equal(rejected.reason.code,'ANSWER_CONFLICT');assert.equal(await countResults(s.sessionId),1);
  });
  for(const firstOp of ['answer','reveal'])await test('AC3 answer vs reveal locked overlap, '+firstOp+' first',async()=>{
    const user=actor(),s=await start(a,user);let unlock=()=>{},locked=()=>{};const ready=new Promise<void>(r=>{locked=r;}),hold=new Promise<void>(r=>{unlock=r;});
    // Hold only the record RPC; private reads must finish before the controlled lock.
    const controlled={async call(name:string,p:Record<string,unknown>){if(name==='journey_record_v1')t1.beforeCommit(async()=>{locked();await hold;});return t1.call(name,p);}};
    const c=createJourneyService({repository:postgresJourneyRepository(controlled),revision:()=>null,isPublished:async()=>false});
    const reveal={...base(s),activityId:'grammar-agreement'};
    const first=c.execute(firstOp,user,firstOp==='answer'?answer(s):reveal);await ready;
    const second=b.execute(firstOp==='answer'?'reveal':'answer',user,firstOp==='answer'?reveal:answer(s));
    for(let i=0;i<100;i++){if((await query('SELECT wait_event_type FROM pg_stat_activity WHERE pid=$1',[pids[1]])).rows[0]?.wait_event_type==='Lock')break;await new Promise(r=>setTimeout(r,10));if(i===99)throw Error('Race did not overlap');}
    unlock();const results=await Promise.allSettled([first,second]);t1.beforeCommit(null);
    const stored=(await query('SELECT result FROM public.journey_activity_results WHERE session_id=$1',[s.sessionId])).rows[0].result;
    assert.equal(stored.operation,firstOp);assert.equal(stored.assisted,firstOp==='reveal');assert.equal(await countResults(s.sessionId),1);
    if(firstOp==='answer')assert.deepEqual((results[0] as PromiseFulfilledResult<unknown>).value,(results[1] as PromiseFulfilledResult<unknown>).value);
    else {assert.equal((results[1] as PromiseRejectedResult).reason.code,'ALREADY_REVEALED');assert.equal(stored.grade,null);}
  });
  let finishedSession: {sessionId:string};let finishedUser:string;let finishedSummary:unknown;
  await test('AC3 concurrent finish => one transition; restart resumes persisted first results/summary',async()=>{
    const user=actor(),s=await start(a,user);
    await query('CREATE TABLE public.fixture_transitions(id uuid); CREATE FUNCTION public.fixture_count_finish() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN INSERT INTO public.fixture_transitions VALUES(NEW.id);RETURN NEW;END $$; CREATE TRIGGER fixture_finish AFTER UPDATE ON public.journey_sessions FOR EACH ROW EXECUTE FUNCTION public.fixture_count_finish()');
    await a.execute('answer',user,answer(s));for(const activityId of ['grammar-be','grammar-final'])await a.execute('reveal',user,{...base(s),activityId});
    const [x,y]=await Promise.all([a.execute('finish',user,base(s)),b.execute('finish',user,base(s))]);assert.deepEqual(x,y);assert.deepEqual(x,{total:3,independent:1,correct:1,assisted:2});
    assert.equal((await query('SELECT count(*) FROM public.fixture_transitions WHERE id=$1',[s.sessionId])).rows[0].count,'1');
    const restarted:PgClient=new Client({connectionString:endpoint.href});await restarted.connect();
    try{const refreshed=await start(svc(transport(restarted)),user);assert.equal(refreshed.sessionId,s.sessionId);assert.equal(refreshed.status,'finished');assert.deepEqual(refreshed.summary,x);assert.equal(refreshed.results.length,3);}finally{await restarted.end();}
    assert.deepEqual(await a.execute('answer',user,answer(s)),(await start(a,user)).results.find((r:{activityId:string})=>r.activityId==='grammar-agreement'));
    finishedSession=s;finishedUser=user;finishedSummary=x;
  });
  await test('AC3 fault after INSERT/UPDATE before COMMIT => SQL zero and HTTP 503, then safe replay',async()=>{
    const user=actor(),s=await start(a,user);
    t1.beforeCommit(async()=>{throw Error('fixture before COMMIT');});
    const res=await journeyHttp(request(answer(s)),'answer',user,a);assert.equal(res.status,503);assert.equal(await countResults(s.sessionId),0);
    t1.beforeCommit(null);await a.execute('answer',user,answer(s));for(const activityId of ['grammar-be','grammar-final'])await a.execute('reveal',user,{...base(s),activityId});
    t1.beforeCommit(async()=>{throw Error('fixture finish before COMMIT');});
    assert.equal((await journeyHttp(request(base(s)),'finish',user,a)).status,503);
    assert.equal((await query('SELECT status FROM public.journey_sessions WHERE id=$1',[s.sessionId])).rows[0].status,'active');
    assert.equal((await query('SELECT count(*) FROM public.fixture_transitions WHERE id=$1',[s.sessionId])).rows[0].count,'0');t1.beforeCommit(null);
    await a.execute('finish',user,base(s));
  });
  await test('AC3 actual COMMIT failure returns HTTP 503 and leaves zero rows',async()=>{
    const user=actor(),s=await start(a,user);
    await query("CREATE FUNCTION public.fixture_commit_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'fixture deferred COMMIT failure'; END $$; CREATE CONSTRAINT TRIGGER fixture_commit_failure AFTER INSERT ON public.journey_activity_results DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.fixture_commit_failure()");
    try {const response=await journeyHttp(request(answer(s)),'answer',user,a);assert.equal(response.status,503);assert.equal(await countResults(s.sessionId),0);}
    finally {await query('DROP TRIGGER fixture_commit_failure ON public.journey_activity_results; DROP FUNCTION public.fixture_commit_failure()');}
  });
  await test('AC3 JSONB object-key permutations replay, changed strings and array order conflict',async()=>{
    const user=actor(),s=await start(a,user,artifacts[1].lesson_slug),v={...base(s),activityId:'collocation-pairs'};
    const x=await a.execute('answer',user,{...v,response:{pairs:{make:'a decision',do:'homework',take:'a break'}}});
    assert.deepEqual(await b.execute('answer',user,{...v,response:{pairs:{take:'a break',do:'homework',make:'a decision'}}}),x);
    await assert.rejects(()=>b.execute('answer',user,{...v,response:{pairs:{take:'a decision',do:'homework',make:'a break'}}}),{code:'ANSWER_CONFLICT'});
    const g=await start(a,user);const v2={...base(g),activityId:'grammar-final'};
    await a.execute('answer',user,{...v2,response:{order:['She','makes','breakfast','every','morning']}});
    await assert.rejects(()=>b.execute('answer',user,{...v2,response:{order:['every','morning','She','makes','breakfast']}}),{code:'ANSWER_CONFLICT'});
    const v3={...base(g),activityId:'grammar-be'};await a.execute('answer',user,{...v3,response:{blanks:['am','are']}});
    await assert.rejects(()=>b.execute('answer',user,{...v3,response:{blanks:['Am','are']}}),{code:'ANSWER_CONFLICT'});
  });
  await test('negative HTTP/adapter payload authority, foreign IDs, unsupported shapes and UTF8 byte caps',async()=>{
    const user=actor(),s=await start(a,user);
    for(const raw of [{...answer(s),userId:users[0]},{...answer(s),score:1},{...answer(s),correct:true},{...answer(s),lessonSlug:'foreign'},{...answer(s),response:{choice:'My father works at home.',score:1}},{...base(s),activityId:'grammar-be',response:{blanks:['am']}},{...base(s),activityId:'grammar-final',response:{order:['foreign']}},{...answer(s),response:{type:'dictation'}}])
      assert.equal((await journeyHttp(request(raw),'answer',user,a)).status,400);
    assert.equal((await journeyHttp(request({...answer(s),response:{choice:'界'.repeat(3000)}}),'answer',user,a)).status,413);
    for(const extra of [{score:1},{correct:true},{userId:users[0]},{key_version:artifacts[0].key_version}])
      await assert.rejects(()=>postgresJourneyRepository(t1).executeAtomic('answer',user,{...answer(s),...extra}),{status:400});
    await assert.rejects(()=>a.execute('answer',user,{...answer(s),activityId:'foreign'}),{status:404});
    await assert.rejects(()=>a.execute('answer',actor(),answer(s)),{status:404,code:'SESSION_UNAVAILABLE'});
    await assert.rejects(()=>start(a,user,'foreign-lesson'),{status:409});
    await assert.rejects(()=>a.execute('finish',user,base(s)),{code:'INCOMPLETE'});
    await assert.rejects(()=>a.execute('finish',user,{...base(s),revision:'b0-r99-20261208'}),{status:409});assert.equal(await countResults(s.sessionId),0);
  });
  await test('negative SQL rejects forged response/evaluation and unknown/banned actors in all four RPCs',async()=>{
    const user=actor(),s=await start(a,user),p={p_user:user,p_session:s.sessionId,p_revision:revision,p_key_version:artifacts[0].key_version,p_activity:'grammar-agreement',p_operation:'answer',p_response:{choice:'My father works at home.'},p_evaluation:{correct:true,score:1,expected:artifacts[0].keys[0].expected_display}};
    for(const delta of [{p_operation:'other'},{p_response:{choice:'foreign'}},{p_response:{choice:'My father works at home.',correct:true}},{p_evaluation:{correct:true,score:0,expected:p.p_evaluation.expected}},{p_evaluation:{correct:true,score:2,expected:p.p_evaluation.expected}},{p_evaluation:{correct:true,score:1,expected:'forged'}},{p_evaluation:{...p.p_evaluation,userId:user}},{p_key_version:'0'.repeat(64)},{p_response:{choice:'界'.repeat(3000)}},{p_operation:'reveal',p_response:{choice:'x'}}])await assert.rejects(()=>t1.call('journey_record_v1',{...p,...delta}));
    for(const u of [users[44],randomUUID()])for(const name of Object.keys(sigs))await assert.rejects(()=>t1.call(name,{...p,p_user:u,p_lesson:slug}),{message:'UNAUTHORIZED'});
    assert.equal(await countResults(s.sessionId),0);
  });
  await test('AC4 public API session whitelist; all nine private keys graded only server-side',async()=>{
    const user=actor(),scans=[];
    for(const art of artifacts) {
      const response=await journeyHttp(request({lessonSlug:art.lesson_slug,revision}),'session',user,a);assert.equal(response.status,200);
      const text=await response.text();assert.ok(!/"(?:answer|canonicalResponse|option_rationales|activity_keys|explanation_id|keyVersion|key_version)"/.test(text));scans.push({lesson:art.lesson_slug,status:200,bytes:Buffer.byteLength(text),leaks:0});
      const s=JSON.parse(text);for(const k of art.keys)await a.execute('reveal',user,{...base(s),activityId:k.activity_id});await a.execute('finish',user,base(s));
    }
    write('api-scan.json',{scans,leaks:0,note:'Post-answer/reveal rationale is intentionally allowed only for that activity; no catalog serialization'});
  });
  await test('AC3 all nine pilot answers traverse private-read/grader/record/finish correctly',async()=>{
    const user=actor();
    for(const art of artifacts){
      const s=await start(a,user,art.lesson_slug);
      for(const k of art.keys){
        const response=k.type==='mcq'?{choice:k.answer.correct}:k.type==='cloze'?{blanks:k.answer.blanks.map((v:string[])=>v[0])}:
          k.type==='order'?{order:['She','makes','breakfast','every','morning']}:{pairs:Object.fromEntries(k.answer.pairs.map((p:{left:string;right:string})=>[p.left,p.right]))};
        const r=await a.execute('answer',user,{...base(s),activityId:k.activity_id,response});assert.equal(r.grade.correct,true);assert.equal(r.assisted,false);
      }
      assert.deepEqual(await a.execute('finish',user,base(s)),{total:3,independent:3,correct:3,assisted:0});
    }
  });
  await test('negative published key/revision mutation and seed changed-artifact overwrite rejected',async()=>{
    for(const sql of ["UPDATE journey_private.revisions SET manifest='{}' WHERE status='published'","DELETE FROM journey_private.revisions WHERE status='published'","UPDATE journey_private.activity_keys SET explanation='tamper'","DELETE FROM journey_private.activity_keys"])
      await assert.rejects(()=>query(sql),/IMMUTABLE/);
    // Simulate disk artifact drift without mutating production data or shipping a changed fixture file.
    const {PILOT_ACTIVITIES}=await load('lib/lesson-journey/pilots.server.ts');const old=PILOT_ACTIVITIES[slug][0].exercise.explanation_id;
    try{PILOT_ACTIVITIES[slug][0].exercise.explanation_id='changed seed artifact';await assert.rejects(()=>seedPilot(owner),/Immutable revision differs/);}finally{PILOT_ACTIVITIES[slug][0].exercise.explanation_id=old;}
  });
  await test('AC4 full legacy row/schema/policy fingerprints identical after seed/races/finish',async()=>{
    const after=await fingerprint();write('fingerprint-before-after.json',{before,after,identical:JSON.stringify(before)===JSON.stringify(after),scope:'Standalone prerequisite subset and sentinel rows; no claim of production parity'});assert.deepEqual(after,before);
  });
  await test('AC5 guarded retire preserves history; private-read -> retire -> record rejects stale 409',async()=>{
    const user=actor(),s=await start(a,user);const privateRow=await t1.call('journey_private_revision_v1',{p_user:user,p_session:s.sessionId,p_revision:revision});
    const counts=(await query('SELECT (SELECT count(*) FROM public.journey_sessions) sessions,(SELECT count(*) FROM public.journey_activity_results) results')).rows[0];
    const retired=await seedPilot(owner,{retire:true});write('seed-retire.json',retired);
    const stale={p_user:user,p_session:s.sessionId,p_revision:revision,p_key_version:privateRow.keyVersion,p_activity:'grammar-agreement',p_operation:'answer',p_response:{choice:'My father works at home.'},p_evaluation:{correct:true,score:1,expected:artifacts[0].keys[0].expected_display}};
    await assert.rejects(()=>postgresJourneyRepository(t1).executeAtomic('answer',user,answer(s)),{status:409});
    try{await t1.call('journey_record_v1',stale);assert.fail('stale keys accepted');}catch(e){assert.equal((e as Error).message,'REVISION_MISMATCH');}
    assert.deepEqual((await query('SELECT (SELECT count(*) FROM public.journey_sessions) sessions,(SELECT count(*) FROM public.journey_activity_results) results')).rows[0],counts);
    await assert.rejects(()=>seedPilot(owner),/Retired revision/);
    assert.ok(finishedSession!&&finishedUser!&&finishedSummary!);
  });
  write('postgres-summary.json',{passed:checks.length,failed:0,checks,database:db,pids,realPostgres:true,productionTouched:false});
} finally {
  t1.beforeCommit(null);t2.beforeCommit(null);
  await one.end().catch(()=>{});await two.end().catch(()=>{});
  await query('ROLLBACK').catch(()=>{});
  if((await query("SELECT to_regclass('public.journey_sessions') AS t")).rows[0].t){
    await query('DELETE FROM public.journey_activity_results; DELETE FROM public.journey_sessions; DELETE FROM public.profiles; DELETE FROM auth.users');
    const rows=(await query('SELECT (SELECT count(*) FROM auth.users) users,(SELECT count(*) FROM public.profiles) profiles,(SELECT count(*) FROM public.journey_sessions) sessions,(SELECT count(*) FROM public.journey_activity_results) results')).rows[0];
    assert.ok(Object.values(rows).every(v=>v==='0'));
    cleanup={...rows,privateSeedRows:'Removed with disposable database; immutable history was retained until drop'};
  }
  await owner.end();await admin.query('DROP DATABASE '+db);
  assert.equal((await admin.query('SELECT count(*) FROM pg_database WHERE datname=$1',[db])).rows[0].count,'0');await admin.end();
  write('sql-cleanup.json',{cleanup,remainingDatabases:0,checksPassed:checks.length});
}
console.log(`${checks.length} real PostgreSQL scenario groups PASS; disposable database removed`);
