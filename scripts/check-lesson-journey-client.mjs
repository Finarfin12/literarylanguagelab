// Static output plus saved local HTTP responses. Never prints private key text on failure.
import fs from 'node:fs';
import path from 'node:path';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,next){return s==='server-only'?{url:'data:text/javascript,export{}',shortCircuit:true}:next(s,c);}});
const {PILOT_ACTIVITIES,PRIVATE_CATALOG_MARKER}=await import('../lib/lesson-journey/pilots.server.ts');
const evidence=path.resolve(process.argv[2]??'.journey-b1-evidence');
const walk=root=>fs.existsSync(root)?fs.readdirSync(root,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(root,e.name)):[path.join(root,e.name)]):[];
const needles=[{id:'private-marker',text:PRIVATE_CATALOG_MARKER},...['option_rationales','activity_keys','canonicalResponse','key_version'].map(text=>({id:text,text})),
 ...Object.values(PILOT_ACTIVITIES).flatMap(activities=>activities.flatMap(a=>[
   {id:a.id+':answer',text:JSON.stringify(a.exercise.answer)},
   {id:a.id+':explanation',text:a.exercise.explanation_id},
   ...Object.entries(a.rationales).map(([,text],i)=>({id:a.id+':rationale-'+i,text}))]))];
const matches=[];let staticFiles=0,htmlFiles=0,apiFiles=0;
for(const [kind,files] of [['static',walk('.next/static').filter(f=>/\.(js|json|html|css|map)$/.test(f))],['html',walk(path.join(evidence,'html'))]]) {
 for(const file of files){const text=fs.readFileSync(file,'utf8');if(kind==='static')staticFiles++;else htmlFiles++;
   for(const n of needles)if(text.includes(n.text)||text.includes(JSON.stringify(n.text).slice(1,-1)))matches.push({kind,file,needle:n.id});
 }
}
for(const file of walk(path.join(evidence,'api')).filter(f=>f.endsWith('.json'))) {
 const value=JSON.parse(fs.readFileSync(file,'utf8'));apiFiles++;
 const allowed=['sessionId','revision','status','config','exercises','results','summary'];
 if(Object.keys(value).some(k=>!allowed.includes(k)))matches.push({kind:'api',file,needle:'unknown session property'});
 const serialized=JSON.stringify(value);
 for(const key of ['answer','option_rationales','activity_keys','canonicalResponse','key_version','keyVersion','explanation_id'])
   if(new RegExp('"'+key+'"\\s*:').test(serialized))matches.push({kind:'api',file,needle:key});
 for(const e of value.exercises??[])if(Object.keys(e).some(k=>!['id','type','prompt'].includes(k)))matches.push({kind:'api',file,needle:'unknown exercise property'});
 // A resumed first result legitimately includes that one activity's grade/rationale, never the private catalog.
}
const report={staticFiles,htmlFiles,apiFiles,patterns:needles.length,leaks:matches.length,matches,
 scope:'Real Next static chunks + SSR HTML fixtures + local HTTP session responses. Feedback in stored results is intentionally public.',
 complete:staticFiles>0&&htmlFiles===3&&apiFiles===3};
fs.writeFileSync(path.join(evidence,'client-scan.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
if(matches.length||!report.complete)process.exitCode=1;
