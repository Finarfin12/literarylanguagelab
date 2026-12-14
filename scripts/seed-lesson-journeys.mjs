// Executor E1 hanya localhost. Tidak membaca .env atau menyambung diam-diam.
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks, createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
registerHooks({resolve(s,c,next){return s==='server-only'?{url:'data:text/javascript,export{}',shortCircuit:true}:next(s,c);}});
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {loadModules}=await import('./lib/load-modules.mjs');
const {JOURNEY_ACTIVITIES,journeyKeyVersion}=await import('../lib/lesson-journey/registry.server.ts');
const {loadJourneyPresentation}=await import('../lib/lesson-journey/catalog.server.ts');
const {canonicalArtifact,PILOT_ACTIVITIES}=await import('../lib/lesson-journey/pilots.server.ts');
const {gradeAnswer}=await import('../lib/exercises/grade.ts');
const keyColumns='activity_id,ordinal,type,prompt,answer,explanation,option_rationales,expected_display';

export function journeyArtifacts(){
  const source=loadModules(root+'/content/modules');
  if(source.problems.length)throw Error(source.problems.join('\n'));
  return source.subjects.flatMap(s=>s.lessons.filter(({lesson})=>Object.hasOwn(JOURNEY_ACTIVITIES,lesson.slug)).map(({lesson})=>{
    const p=loadJourneyPresentation(lesson.slug,lesson.body_md);
    if(!p)throw Error('Invalid presentation '+lesson.slug);
    const keys=JOURNEY_ACTIVITIES[lesson.slug].map((a,i)=>({activity_id:a.id,ordinal:i+1,type:a.exercise.type,
      prompt:a.exercise.prompt,answer:a.exercise.answer,explanation:a.exercise.explanation_id,
      option_rationales:a.rationales,expected_display:gradeAnswer(a.exercise,{}).expected}));
    const hash=journeyKeyVersion(lesson.slug,p.config);
    if(hash!==createHash('sha256').update(canonicalArtifact({manifest:p.config,keys})).digest('hex'))throw Error('Hash mismatch');
    return {subject:s.subject.slug,lesson_slug:lesson.slug,revision:p.config.revision,key_version:hash,manifest:p.config,keys,
      body_md5:createHash('md5').update(lesson.body_md).digest('hex')};
  }));
}

/** Retire hanya exact IDs dari rencana yang direview, tanpa sesi dan tanpa menyentuh pilot historis. */
export async function seedJourneyBatch(client,{slugs,dryRun=false,retire=false,expectedIds={}}={}){
  if(!Array.isArray(slugs)||slugs.length<1||slugs.length>10||new Set(slugs).size!==slugs.length||dryRun&&retire)
    throw Error('Explicit unique batch of 1–10 slugs required');
  const artifacts=journeyArtifacts().filter(a=>slugs.includes(a.lesson_slug)).sort((a,b)=>a.lesson_slug.localeCompare(b.lesson_slug));
  if(artifacts.length!==slugs.length)throw Error('Unknown reviewed slug');
  if(retire&&(Object.keys(expectedIds).length!==slugs.length||slugs.some(s=>Object.hasOwn(PILOT_ACTIVITIES,s)||!/^([a-f0-9]{8}-)([a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(expectedIds[s]??''))))
    throw Error('Exact reviewed non-pilot retirement IDs required');
  await client.query('BEGIN');
  try{
    await client.query("SET LOCAL lock_timeout='5s'; SET LOCAL statement_timeout='30s'");
    await client.query('LOCK TABLE public.study_lessons IN SHARE MODE');
    await client.query('LOCK TABLE public.journey_activity_results, public.journey_sessions, journey_private.activity_keys, journey_private.revisions IN SHARE ROW EXCLUSIVE MODE');
    const plan=[];
    for(const a of artifacts){
      const live=(await client.query('SELECT status,md5(body_md) body_md5 FROM public.study_lessons WHERE slug=$1',[a.lesson_slug])).rows;
      if(live.length!==1||live[0].status!=='published'||live[0].body_md5!==a.body_md5)throw Error('Published body drift '+a.lesson_slug);
      let r=(await client.query('SELECT * FROM journey_private.revisions WHERE lesson_slug=$1 AND revision=$2',[a.lesson_slug,a.revision])).rows[0];
      const existed=!!r;
      if(r){
        const keys=(await client.query(`SELECT ${keyColumns} FROM journey_private.activity_keys WHERE revision_id=$1 ORDER BY ordinal`,[r.id])).rows;
        if(r.key_version!==a.key_version||canonicalArtifact(r.manifest)!==canonicalArtifact(a.manifest)||canonicalArtifact(keys)!==canonicalArtifact(a.keys)||r.status!=='published')
          throw Error('Immutable full-field drift '+a.lesson_slug);
        if(retire){
          if(r.id!==expectedIds[a.lesson_slug])throw Error('Retirement ID drift');
          const usage=(await client.query('SELECT count(*)::int n FROM public.journey_sessions WHERE revision_id=$1',[r.id])).rows[0].n;
          if(usage!==0)throw Error('Revision has usage');
          await client.query("UPDATE journey_private.revisions SET status='retired' WHERE id=$1",[r.id]);
        }
      }else{
        if(retire)throw Error('Missing exact retirement target');
        if((await client.query("SELECT id FROM journey_private.revisions WHERE lesson_slug=$1 AND status='published'",[a.lesson_slug])).rowCount)
          throw Error('Different active revision exists');
        if(!dryRun){
          r=(await client.query("INSERT INTO journey_private.revisions(lesson_slug,revision,key_version,manifest,status)VALUES($1,$2,$3,$4,'draft')RETURNING *",[a.lesson_slug,a.revision,a.key_version,a.manifest])).rows[0];
          for(const k of a.keys)await client.query('INSERT INTO journey_private.activity_keys(revision_id,activity_id,ordinal,type,prompt,answer,explanation,option_rationales,expected_display)VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',
            [r.id,k.activity_id,k.ordinal,k.type,k.prompt,k.answer,k.explanation,k.option_rationales,k.expected_display]);
          await client.query("UPDATE journey_private.revisions SET status='published' WHERE id=$1",[r.id]);
        }
      }
      if(!dryRun){
        const full=(await client.query('SELECT lesson_slug,revision,key_version,manifest,status FROM journey_private.revisions WHERE id=$1',[r.id])).rows[0];
        const keys=(await client.query(`SELECT ${keyColumns} FROM journey_private.activity_keys WHERE revision_id=$1 ORDER BY ordinal`,[r.id])).rows;
        if(canonicalArtifact(full)!==canonicalArtifact({lesson_slug:a.lesson_slug,revision:a.revision,key_version:a.key_version,manifest:a.manifest,status:retire?'retired':'published'})||canonicalArtifact(keys)!==canonicalArtifact(a.keys))
          throw Error('Precommit full-field mismatch');
      }
      plan.push({slug:a.lesson_slug,revision:a.revision,id:r?.id??null,hash:a.key_version,keys:a.keys.length,
        action:retire?'retired':existed?'unchanged':dryRun?'would-publish':'published'});
    }
    await client.query(dryRun?'ROLLBACK':'COMMIT');
    return {dryRun,retire,plan};
  }catch(e){
    // COMMIT ambigu tidak diulang. Readback IDs/slug/hash diperlukan sebelum keputusan lain.
    await client.query('ROLLBACK');
    throw e;
  }
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const flags=process.argv.slice(2),batchFlag=flags.find(a=>a.startsWith('--batch='));
  if(flags.some(f=>!['--dry-run','--retire'].includes(f)&&!f.startsWith('--batch=')))throw Error('Unknown flag');
  if(!batchFlag)throw Error('--batch=<reviewed JSON with slugs and optional expectedIds> required');
  const batch=JSON.parse(fs.readFileSync(batchFlag.slice(8),'utf8'));
  const url=process.env.JOURNEY_DATABASE_URL;
  if(!url||!['localhost','127.0.0.1','[::1]'].includes(new URL(url).hostname))throw Error('E1 executor is local-only');
  const {Client}=createRequire(import.meta.url)('pg'),client=new Client({connectionString:url});
  try{await client.connect();console.log(JSON.stringify(await seedJourneyBatch(client,{...batch,dryRun:flags.includes('--dry-run'),retire:flags.includes('--retire')}),null,2));}
  finally{await client.end();}
}
