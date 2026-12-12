// Reviewed administrator-only seed. Never loads .env or silently connects to a live project.
import path from 'node:path';
import {createRequire,registerHooks} from 'node:module';
import {pathToFileURL,fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
registerHooks({resolve(s,c,next){return s==='server-only'?{url:'data:text/javascript,export{}',shortCircuit:true}:next(s,c);}});
const {Client}=require('pg');
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const load=p=>import(pathToFileURL(path.join(repo,p)).href);
const {loadModules}=await load('scripts/lib/load-modules.mjs');
const {PILOT_ACTIVITIES,canonicalArtifact,keyVersion}=await load('lib/lesson-journey/pilots.server.ts');
const {loadPilotPresentation}=await load('lib/lesson-journey/catalog.server.ts');
const {gradeAnswer,validateExerciseDraft}=await load('lib/exercises/grade.ts');
export function pilotArtifacts() {
  const loaded=loadModules(path.join(repo,'content/modules'));
  const lessons=new Map(loaded.subjects.flatMap(s=>s.lessons.map(r=>[r.lesson.slug,r.lesson])));
  return Object.entries(PILOT_ACTIVITIES).map(([slug,activities])=>{
    const lesson=lessons.get(slug); if(!lesson) throw Error('Missing pilot lesson');
    const presentation=loadPilotPresentation(slug,lesson.body_md);if(!presentation)throw Error('Invalid manifest/section coverage');
    const keys=activities.map((a,i)=>{
      if(!validateExerciseDraft(a.exercise).ok)throw Error('Invalid private key shape');
      return {activity_id:a.id,ordinal:i+1,type:a.exercise.type,prompt:a.exercise.prompt,answer:a.exercise.answer,
        explanation:a.exercise.explanation_id,option_rationales:a.rationales,expected_display:gradeAnswer(a.exercise,{}).expected};
    });
    const manifest=presentation.config, key_version=keyVersion(slug,manifest);
    return {lesson_slug:slug,revision:manifest.revision,key_version,manifest,keys,lesson};
  });
}
export async function seedPilot(client,{dryRun=false,retire=false}={}) {
  if(dryRun&&retire)throw Error('Choose --dry-run or --retire');
  const artifacts=pilotArtifacts();
  if(artifacts.length!==3||artifacts.reduce((n,a)=>n+a.keys.length,0)!==9)throw Error('Pilot count guard');
  const plan=[];
  await client.query(dryRun?'BEGIN READ ONLY':'BEGIN');
  try {
    await client.query("SET LOCAL lock_timeout='5s'; SET LOCAL statement_timeout='30s'");
    // Serialize competing seed administrators, independently of service-role session locks.
    if(!dryRun) await client.query("SELECT pg_advisory_xact_lock(hashtextextended('journey-pilot-seed-v1',0))");
    for(const a of artifacts) {
      const hash=(await import('node:crypto')).createHash('sha256').update(canonicalArtifact({manifest:a.manifest,keys:a.keys})).digest('hex');
      if(hash!==a.key_version||!/^[0-9a-f]{64}$/.test(hash))throw Error('SHA256 guard');
      const live=await client.query("SELECT status FROM public.study_lessons WHERE slug=$1",[a.lesson_slug]);
      if(live.rows[0]?.status!=='published')throw Error('Pilot lesson unavailable: '+a.lesson_slug);
      const existing=await client.query('SELECT * FROM journey_private.revisions WHERE lesson_slug=$1 AND revision=$2'+(dryRun?'':' FOR UPDATE'),[a.lesson_slug,a.revision]);
      const r=existing.rows[0];
      if(r) {
        const keys=(await client.query('SELECT activity_id,ordinal,type,prompt,answer,explanation,option_rationales,expected_display FROM journey_private.activity_keys WHERE revision_id=$1 ORDER BY ordinal',[r.id])).rows;
        if(r.key_version!==hash||canonicalArtifact(r.manifest)!==canonicalArtifact(a.manifest)||canonicalArtifact(keys)!==canonicalArtifact(a.keys))
          throw Error('Immutable revision differs: '+a.lesson_slug);
        if(!['published','retired'].includes(r.status))throw Error('Unexpected existing draft; review separately');
        if(!retire&&r.status==='retired')throw Error('Retired revision cannot be republished');
        if(retire&&!dryRun&&r.status==='published')await client.query("UPDATE journey_private.revisions SET status='retired' WHERE id=$1",[r.id]);
        plan.push({lesson:a.lesson_slug,revision:a.revision,key_version:hash,keys:keys.length,action:retire?'retire':'unchanged'});
      } else {
        if(retire)throw Error('Missing revision; retire count guard');
        if(!dryRun) {
          const id=(await client.query("INSERT INTO journey_private.revisions(lesson_slug,revision,key_version,manifest,status) VALUES($1,$2,$3,$4,'draft') RETURNING id",[a.lesson_slug,a.revision,hash,a.manifest])).rows[0].id;
          await client.query('SELECT id FROM journey_private.revisions WHERE id=$1 FOR UPDATE',[id]);
          for(const k of a.keys)await client.query('INSERT INTO journey_private.activity_keys(revision_id,activity_id,ordinal,type,prompt,answer,explanation,option_rationales,expected_display) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',[id,k.activity_id,k.ordinal,k.type,k.prompt,k.answer,k.explanation,k.option_rationales,k.expected_display]);
          await client.query("UPDATE journey_private.revisions SET status='published' WHERE id=$1",[id]);
        }
        plan.push({lesson:a.lesson_slug,revision:a.revision,key_version:hash,keys:3,action:dryRun?'would-publish':'published'});
      }
    }
    await client.query(dryRun?'ROLLBACK':'COMMIT');
    return {dryRun,retire,revisions:3,keys:9,plan};
  } catch(error) {await client.query('ROLLBACK');throw error;}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const flags=process.argv.slice(2);
  if(flags.some(f=>!['--dry-run','--retire','--allow-remote'].includes(f)))throw Error('Unknown flag');
  const connectionString=process.env.JOURNEY_DATABASE_URL;
  if(!connectionString)throw Error('JOURNEY_DATABASE_URL required; credentials are never read from project files');
  const host=new URL(connectionString).hostname;
  if(!['127.0.0.1','localhost','[::1]'].includes(host)&&!flags.includes('--allow-remote'))throw Error('Remote seed requires explicit --allow-remote and a separately approved rollout');
  const client=new Client({connectionString});
  try {await client.connect();console.log(JSON.stringify(await seedPilot(client,{dryRun:flags.includes('--dry-run'),retire:flags.includes('--retire')}),null,2));}
  catch {console.error('Seed failed; transaction rolled back. Check reviewed metadata and permissions. No credential or key material logged.');process.exitCode=1;}
  finally {await client.end();}
}
