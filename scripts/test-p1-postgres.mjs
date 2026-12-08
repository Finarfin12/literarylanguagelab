// Native PostgreSQL integration tests. Dedicated disposable DB, loopback only, no Supabase credentials.
// Start an isolated cluster first; see docs/security/P1.md. Never use a production connection.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const binary=process.argv[2];
const port=process.argv[3] ?? '55439';
const evidence=path.resolve(process.argv[4] ?? '.p1-sql-results');
if(!binary || !/^\d{4,5}$/.test(port)) throw Error('Usage: node scripts/test-p1-postgres.mjs <psql executable> <isolated port> <evidence dir>');
fs.mkdirSync(evidence,{recursive:true});
const db=`p1_fixture_${Date.now()}`;
const args=(database)=>['-X','-h','127.0.0.1','-p',port,'-U','p1_local','-d',database,'-v','ON_ERROR_STOP=1'];
let logs='', passed=0;
function call(extra,{database=db,fail=false}={}) {
  const r=spawnSync(binary,[...args(database),...extra],{encoding:'utf8'});
  logs+=`\n$ psql ${database} ${extra.join(' ')}\n${r.stdout ?? ''}${r.stderr ?? ''}`;
  if((r.status===0)===fail) throw Error(`Unexpected SQL exit ${r.status}: ${r.stderr}`);
  return r;
}
const sql=(s,opts)=>call(['-c',s],opts);
const file=(s,opts)=>call(['-f',s],opts);
function check(label){passed++;console.log(`PASS ${label}`);}
const migration='supabase/migrations/0039_p1_text_avatar_signup.sql';
try {
  sql(`CREATE DATABASE ${db}`,{database:'postgres'});
  file('tests/sql/p1/setup.sql'); file('tests/sql/p1/before.sql'); check('baseline vulnerabilities reproduced on real PostgreSQL');
  sql('CREATE POLICY "fixture drift" ON public.texts FOR UPDATE USING(true) WITH CHECK(true)');
  file(migration,{fail:true});
  sql("SELECT public.p1_assert(to_regprocedure('public.p1_text_owner_immutable()') IS NULL,'drift abort atomic before mutation')");
  sql('DROP POLICY "fixture drift" ON public.texts'); check('unknown text OR policy aborts migration');
  sql('CREATE POLICY "fixture drift" ON storage.objects FOR UPDATE USING(true) WITH CHECK(true)');
  file(migration,{fail:true}); sql('DROP POLICY "fixture drift" ON storage.objects'); check('unknown storage OR policy aborts migration');
  sql('ALTER TABLE public.profiles DROP CONSTRAINT profiles_username_key');
  file(migration,{fail:true}); sql('ALTER TABLE public.profiles ADD CONSTRAINT profiles_username_key UNIQUE(username)'); check('missing username uniqueness aborts migration');
  sql('CREATE ROLE p1_inherited NOLOGIN; GRANT UPDATE ON public.texts TO p1_inherited; GRANT p1_inherited TO anon');
  file(migration,{fail:true});
  sql("SELECT public.p1_assert(EXISTS(SELECT 1 FROM pg_policies WHERE tablename='texts' AND policyname='Users can update own texts') AND to_regprocedure('public.p1_text_owner_immutable()') IS NULL,'failed ACL prerequisite rolls back policy drop')");
  sql('REVOKE p1_inherited FROM anon; REVOKE UPDATE ON public.texts FROM p1_inherited; DROP ROLE p1_inherited'); check('inherited anon UPDATE detected and transaction fully rolled back');
  file(migration); file('tests/sql/p1/after.sql'); check('patched role/ownership/avatar/signup SQL scenarios');
  // Two actual independent connections compete for the same username, first holds its transaction open.
  const firstSQL="BEGIN;\nINSERT INTO auth.users(id,email) VALUES('12345678-aaaa-4aaa-8aaa-aaaaaaaaaaaa','p1-race@example.test');\n\\echo P1_READY\nSELECT pg_sleep(2);\nCOMMIT;\n";
  const secondSQL="INSERT INTO auth.users(id,email) VALUES('12345678-bbbb-4bbb-8bbb-bbbbbbbbbbbb','p1-race@other.invalid');";
  const first=spawn(binary,args(db),{stdio:['pipe','pipe','pipe']});
  let out1='',err1='';
  const ready=new Promise((resolve,reject)=>{
    first.stdout.on('data',d=>{out1+=d; if(out1.includes('P1_READY'))resolve();});
    first.stderr.on('data',d=>err1+=d);
    first.on('error',reject);
    first.on('exit',code=>{if(code!==0 || !out1.includes('P1_READY'))reject(Error(err1 || 'No overlap checkpoint'));});
  });
  const finished=new Promise((resolve,reject)=>first.on('exit',code=>code===0?resolve():reject(Error(err1))));
  first.stdin.end(firstSQL);
  await ready;
  const start=Date.now(); const second=sql(secondSQL); const elapsed=Date.now()-start;
  await finished; logs+=`\nCONNECTION 1\n${out1}${err1}\nCONNECTION 2 elapsed=${elapsed}ms\n${second.stdout}`;
  if(elapsed<800) throw Error('Race did not prove overlap; second insert must wait for first transaction');
  sql("SELECT public.p1_assert((SELECT count(*)=2 AND count(DISTINCT username)=2 FROM public.profiles WHERE id IN('12345678-aaaa-4aaa-8aaa-aaaaaaaaaaaa','12345678-bbbb-4bbb-8bbb-bbbbbbbbbbbb')),'two-connection username race keeps both profiles')");
  check('two PostgreSQL connections username race');
  // An unrelated constraint failure must propagate and roll back auth plus profile insert.
  sql("ALTER TABLE public.profiles ADD CONSTRAINT p1_full_name_unique UNIQUE(full_name)");
  sql("INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES('12345678-cccc-4ccc-8ccc-cccccccccccc','p1-fail@example.test',jsonb_build_object('full_name',repeat('x',120)))",{fail:true});
  sql("SELECT public.p1_assert(NOT EXISTS(SELECT 1 FROM auth.users WHERE email='p1-fail@example.test'),'trigger failure rolls back auth insert'); ALTER TABLE public.profiles DROP CONSTRAINT p1_full_name_unique");
  check('unrelated unique error is not swallowed');
  file(migration,{fail:true}); check('repeat migration fails closed on changed state');
  file('docs/security/p1-containment-rollback.sql'); file('tests/sql/p1/containment.sql'); check('safe containment rollback preserves repaired signup and reads');
} finally {
  try { file('tests/sql/p1/cleanup.sql'); check('SQL cleanup counts zero'); }
  finally {
    fs.writeFileSync(path.join(evidence,'postgres-tests.txt'),logs);
    fs.writeFileSync(path.join(evidence,'postgres-summary.json'),JSON.stringify({database:db,passed,environment:'Native PostgreSQL; reconstructed subset, not Supabase HTTP services'},null,2));
    sql(`DROP DATABASE IF EXISTS ${db}`,{database:'postgres'});
    fs.writeFileSync(path.join(evidence,'postgres-tests.txt'),logs);
  }
}
console.log(`PASS ${passed} PostgreSQL test groups. Database removed after zero readback.`);
