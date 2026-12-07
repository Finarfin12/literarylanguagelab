// Offline generator. Never connects to a database; approval metadata must match reviewed bytes.
import fs from 'node:fs';
import crypto from 'node:crypto';
const dir=new URL('../data/core-a1-batch05/',import.meta.url);
const raw=fs.readFileSync(new URL('reviewed-draft.json',dir),'utf8');
const content=JSON.parse(raw),sha=crypto.createHash('sha256').update(raw).digest('hex');
const approval=JSON.parse(fs.readFileSync(new URL('approval.json',dir),'utf8'));
if(approval.contentSha256!==sha||content.entries.length!==25)throw Error('Unreviewed or changed content');
const required=["last","child","tell","really","call","before","company","through","down","show","life","man","change","place","long","between","feel","too","still","problem","write","same","lot","great","try"];
if(JSON.stringify(content.entries.map(e=>e.word))!==JSON.stringify(required))throw Error('Wrong target set');
for(const [key,name] of [['language','Terriya'],['independent','Astraiya']]) {
 const review=approval[key];
 if(review?.reviewer!==name||review.contentSha256!==sha||required.some(w=>review.decisions?.[w]!=='pass'))throw Error('Incomplete '+key+' review');
 const report=fs.readFileSync(new URL(review.evidence,dir),'utf8');
 const decisions=new Map(report.split(/\r?\n/).filter(line=>/^\|\s*\d+\s*\|/.test(line)).map(line=>{
  const cells=line.split('|').map(v=>v.trim().replaceAll('`',''));
  return [cells[2],cells[3]];
 }));
 if(!report.includes(sha)||required.some(word=>decisions.get(word)!=='pass'))throw Error('Review evidence mismatch: '+name);
}
for(const e of content.entries){const allowed=['translation_id','example','pos',...(['child','last','too','problem'].includes(e.word)?['definition_en']:[])];if(JSON.stringify(Object.keys(e.proposed).sort())!==JSON.stringify(allowed.sort())||JSON.stringify(Object.keys(e.expected).sort())!==JSON.stringify(allowed.sort()))throw Error('Out of scope proposed fields');if(['child','last','too','problem'].includes(e.word)&&(!e.proposed.definition_en?.trim()||!e.expected.definition_en?.trim()))throw Error('Missing EN CAS');}
const entries=content.entries.map(e=>({...e,review:{language:{reviewer:'Terriya',decision:approval.language.decisions[e.word],contentSha256:sha},independent:{reviewer:'Astraiya',decision:approval.independent.decisions[e.word],contentSha256:sha}}}));
const literal=v=>"'"+String(v).replaceAll("'","''")+"'";
function render(reverse){const stage=entries.map(e=>({...e,expected:reverse?e.proposed:e.expected,proposed:reverse?e.expected:e.proposed}));const payload=JSON.stringify(stage);return `-- Core A1 batch05 ${reverse?'REVERSE':'FORWARD'}; apply only after coordinator review. No user vocabulary writes.
-- Reviewed content SHA256 ${sha}; NGSL 1.2 adapted, CC BY-SA 4.0. See data/core-a1-batch05/.
BEGIN;
CREATE TEMP TABLE core_a1_batch05_stage ON COMMIT DROP AS
 SELECT * FROM jsonb_to_recordset(${literal(payload)}::jsonb) AS x(word text,band integer,cefr_estimate text,sense text,expected jsonb,proposed jsonb,preserve jsonb,review jsonb);
DO $core_a1_guard$
DECLARE n integer;
BEGIN
 IF (SELECT count(*) FROM core_a1_batch05_stage)<>25 OR (SELECT count(DISTINCT word) FROM core_a1_batch05_stage)<>25
 OR ARRAY(SELECT word FROM core_a1_batch05_stage ORDER BY word) IS DISTINCT FROM ARRAY(SELECT unnest(ARRAY[${required.map(literal).join(',')}]) ORDER BY 1) THEN RAISE EXCEPTION 'core_a1_wrong_targets'; END IF;
 IF EXISTS(SELECT 1 FROM core_a1_batch05_stage s WHERE
  s.review->'language'->>'reviewer' IS DISTINCT FROM 'Terriya' OR s.review->'independent'->>'reviewer' IS DISTINCT FROM 'Astraiya'
  OR s.review->'language'->>'decision' IS DISTINCT FROM 'pass' OR s.review->'independent'->>'decision' IS DISTINCT FROM 'pass'
  OR s.review->'language'->>'contentSha256' IS DISTINCT FROM '${sha}' OR s.review->'independent'->>'contentSha256' IS DISTINCT FROM '${sha}'
  OR s.cefr_estimate IS DISTINCT FROM 'A1' OR s.band NOT BETWEEN 101 AND 125) THEN RAISE EXCEPTION 'core_a1_unreviewed_or_out_of_scope'; END IF;
 ${reverse?'':`IF EXISTS(SELECT 1 FROM core_a1_batch05_stage WHERE nullif(btrim(proposed->>'translation_id'),'') IS NULL OR nullif(btrim(proposed->>'example'),'') IS NULL OR nullif(btrim(proposed->>'pos'),'') IS NULL) THEN RAISE EXCEPTION 'core_a1_incomplete_content'; END IF;`}
 PERFORM c.word FROM public.core_words c JOIN core_a1_batch05_stage s USING(word) ORDER BY c.word FOR UPDATE OF c;
 SELECT count(*) INTO n FROM public.core_words c JOIN core_a1_batch05_stage s USING(word) WHERE
  c.band IS NOT DISTINCT FROM s.band AND c.cefr_estimate IS NOT DISTINCT FROM s.cefr_estimate
  AND c.translation_id IS NOT DISTINCT FROM (s.expected->>'translation_id') AND c.example IS NOT DISTINCT FROM (s.expected->>'example')
  AND c.pos IS NOT DISTINCT FROM (s.expected->>'pos') AND c.definition_en IS NOT DISTINCT FROM (CASE WHEN s.word IN ('child','last','too','problem') THEN s.expected->>'definition_en' ELSE s.preserve->>'definition_en' END)
  AND to_jsonb(c.forms) IS NOT DISTINCT FROM s.preserve->'forms' AND c.theme IS NOT DISTINCT FROM (s.preserve->>'theme');
 IF n<>25 THEN RAISE EXCEPTION 'core_a1_baseline_conflict: matched % of 25',n; END IF;
END $core_a1_guard$;
-- Capture this SELECT result as BEFORE evidence.
SELECT c.* FROM public.core_words c JOIN core_a1_batch05_stage s USING(word) ORDER BY c.band;
DO $core_a1_apply$
DECLARE n integer;
BEGIN
 UPDATE public.core_words c SET translation_id=s.proposed->>'translation_id',example=s.proposed->>'example',pos=s.proposed->>'pos',definition_en=CASE WHEN s.word IN ('child','last','too','problem') THEN s.proposed->>'definition_en' ELSE c.definition_en END
 FROM core_a1_batch05_stage s WHERE c.word=s.word;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>25 THEN RAISE EXCEPTION 'core_a1_wrong_affected_count: %',n; END IF;
END $core_a1_apply$;
-- Capture this SELECT result as AFTER evidence. No rank/level/forms/theme or user data is updated.
SELECT c.* FROM public.core_words c JOIN core_a1_batch05_stage s USING(word) ORDER BY c.band;
COMMIT;
`;}
for(const reverse of [false,true])fs.writeFileSync(new URL('../supabase/content-patches/core-a1-batch05-'+(reverse?'reverse':'forward')+'.sql',import.meta.url),render(reverse).replace(/[ \t]+$/gm,''));
console.log('Generated guarded forward/reverse patches for approved content '+sha);
