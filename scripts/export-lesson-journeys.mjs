// Offline draft only. Does not read environment files or connect to any database.
import fs from 'node:fs';
import path from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {journeyArtifacts} from './seed-lesson-journeys.mjs';
import {sqlText,sqlJson,activityKeyInsert} from './lib/journey-seed-sql.mjs';
const destination=process.argv.find(a=>a.startsWith('--out='))?.slice(6);
if(!destination)throw Error('Explicit --out directory required');
if(fs.existsSync(destination))throw Error('Create-only export: destination already exists');
const all=journeyArtifacts(),artifacts=all.filter(a=>a.revision==='pilot-r1-20261212').map(a=>({...a,id:randomUUID()}));
if(artifacts.length!==147||all.length!==150)throw Error('Reviewed coverage changed');
fs.mkdirSync(destination,{recursive:true});
const prefix="BEGIN;\nSET LOCAL lock_timeout='5s';\nSET LOCAL statement_timeout='30s';\nLOCK TABLE public.study_lessons IN SHARE MODE;\nLOCK TABLE public.journey_activity_results,public.journey_sessions,journey_private.activity_keys,journey_private.revisions IN SHARE ROW EXCLUSIVE MODE;\n";
const keyColumns='activity_id,ordinal,type,prompt,answer,explanation,option_rationales,expected_display';
const check=(a,status)=>`IF NOT EXISTS(SELECT 1 FROM journey_private.revisions r WHERE r.id=${sqlText(a.id)}::uuid AND r.lesson_slug=${sqlText(a.lesson_slug)} AND r.revision=${sqlText(a.revision)} AND r.status=${sqlText(status)} AND r.key_version=${sqlText(a.key_version)} AND r.manifest=${sqlJson(a.manifest)}) OR (SELECT jsonb_agg(to_jsonb(k) ORDER BY ordinal) FROM (SELECT ${keyColumns} FROM journey_private.activity_keys WHERE revision_id=${sqlText(a.id)}::uuid) k) IS DISTINCT FROM ${sqlJson(a.keys)} THEN RAISE EXCEPTION 'Exact artifact mismatch'; END IF;`;
const manifest=[];
for(let offset=0;offset<artifacts.length;offset+=10){
 const batch=artifacts.slice(offset,offset+10),number=String(offset/10+1).padStart(2,'0');
 let seed=prefix,retire=prefix,readback='';
 for(const a of batch){
  seed+=`DO $guard$ BEGIN IF NOT EXISTS(SELECT 1 FROM public.study_lessons WHERE slug=${sqlText(a.lesson_slug)} AND status='published' AND md5(body_md)=${sqlText(a.body_md5)}) OR EXISTS(SELECT 1 FROM journey_private.revisions WHERE lesson_slug=${sqlText(a.lesson_slug)}) THEN RAISE EXCEPTION 'Published body or exact empty history drift'; END IF; END $guard$;\n`;
  seed+=`INSERT INTO journey_private.revisions(id,lesson_slug,revision,key_version,manifest,status) VALUES(${sqlText(a.id)}::uuid,${sqlText(a.lesson_slug)},${sqlText(a.revision)},${sqlText(a.key_version)},${sqlJson(a.manifest)},'draft');\n`;
  seed+=a.keys.map(k=>activityKeyInsert(a.id,k)).join('\n')+'\n';
  seed+=`UPDATE journey_private.revisions SET status='published' WHERE id=${sqlText(a.id)}::uuid;\nDO $check$ BEGIN ${check(a,'published')} END $check$;\n`;
  retire+=`DO $guard$ BEGIN ${check(a,'published')} IF EXISTS(SELECT 1 FROM public.journey_sessions WHERE revision_id=${sqlText(a.id)}::uuid) THEN RAISE EXCEPTION 'Revision already used'; END IF; END $guard$;\nUPDATE journey_private.revisions SET status='retired' WHERE id=${sqlText(a.id)}::uuid;\nDO $check$ BEGIN ${check(a,'retired')} END $check$;\n`;
  readback+=`SELECT id,lesson_slug,revision,key_version,manifest,status,(SELECT jsonb_agg(to_jsonb(k) ORDER BY ordinal) FROM (SELECT ${keyColumns} FROM journey_private.activity_keys WHERE revision_id=r.id) k) AS keys,(SELECT count(*) FROM public.journey_sessions WHERE revision_id=r.id) AS usage FROM journey_private.revisions r WHERE id=${sqlText(a.id)}::uuid;\n`;
 }
 for(const [name,content]of [[`batch-${number}-seed.sql`,seed+'COMMIT;\n'],[`batch-${number}-retire.sql`,retire+'COMMIT;\n'],[`batch-${number}-readback.sql`,readback]]){
  fs.writeFileSync(path.join(destination,name),content);manifest.push({name,sha256:createHash('sha256').update(content).digest('hex')});
 }
}
fs.writeFileSync(path.join(destination,'private-canonical.json'),JSON.stringify(artifacts,null,2));
fs.writeFileSync(path.join(destination,'manifest.json'),JSON.stringify({status:'DRAFT ONLY; cloud preflight and review required',revisions:147,keys:441,preservedPilotRevisions:3,batches:15,files:manifest},null,2));
console.log('Created 15 offline draft batches; 147 additive revisions, 441 keys. No database connection.');
