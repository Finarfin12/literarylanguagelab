// Acceptance checks against the approved audit, using the importer's output.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadModules } from './lib/load-modules.mjs';
import { parseSourceLine } from './lib/parse-lesson.mjs';
const result=[];
for(const [slug,total,pending] of [['bunyi-bahasa',28,5],['bahasa-indonesia-penerjemah',15,0]]) {
 const {subjects,problems}=loadModules('content/modules',{only:slug});assert.deepEqual(problems,[]);
 const s=subjects[0];
 const audit=fs.readFileSync(`docs/content-audits/s6-s7/${slug}.md`,'utf8');
 const blocks=[...audit.matchAll(/```yaml\s*\n(sources:\n.*?)\n```/gs)].map(m=>m[1].split('\n').slice(1).filter(Boolean).map(l=>parseSourceLine(l.replace(/^- /,''))));
 const rows=[...s.lessons.map(l=>l.lesson.sources),s.subject.sources];
 assert.deepEqual(rows,blocks);assert.equal(rows.flat().length,total);
 assert.equal(rows.flat().filter(x=>x.status==='perlu-cek').length,pending);
 assert(!rows.flat().some(x=>/wikipedia/i.test(JSON.stringify(x))));
 assert(rows.flat().every(x=>!('note' in x)));
 const body=s.lessons.map(l=>l.lesson.body_md+'\n'+l.lesson.summary_md+'\n'+JSON.stringify(l.exercises)).join('\n')+JSON.stringify(s.quiz);
 for(const old of ['Pasangan ini hampir minimal','pertahankan getaran pita suara sampai akhir','Konsonan akhir bersuara perlu mempertahankan getaran','hanya huruf pertama dan nama diri yang berkapital','Bahasa Indonesia tidak memakai koma sebelum','Bilangan satu sampai sepuluh biasanya','pilih apakah selanjutnya dimiringkan','jabatan tanpa nama berhuruf kecil'])assert(!body.includes(old),old);
 if(slug==='bunyi-bahasa') {
  assert(body.includes('Berdasarkan transkripsi yang digunakan di sini, pasangan ini minimal'));
  assert(body.includes('tidak menampilkan transkripsi *shoes*'));assert(body.includes('masih perlu diverifikasi langsung'));
  assert(body.includes('American English'));assert(body.includes('tidak otomatis berlaku untuk semua aksen'));
 } else {
  for(const phrase of ['kata tugas yang tidak berada di awal','termasuk sebelum *dan*','dapat dinyatakan dengan satu kata','Pengecualiannya ialah bilangan dalam perincian berurutan','pada setiap kemunculan','Nama diri dalam bahasa asing','menjadi pengganti nama orang','jabatan sebagai sebutan umum berhuruf kecil'])assert(body.includes(phrase),phrase);
 }
 result.push({slug,blocks:rows.length,sources:total,pending,exercises:s.lessons.reduce((n,l)=>n+l.exercises.length,0),quiz:s.quiz.exercises.length,approvedSourcesMatch:true,oldClaims:0});
}
const versions=['package.json','package-lock.json'].map(f=>JSON.parse(fs.readFileSync(f,'utf8')));
assert.equal(versions[0].version,'0.5.5');assert.equal(versions[1].version,'0.5.5');assert.equal(versions[1].packages[''].version,'0.5.5');
console.log(JSON.stringify({checks:'passed',result},null,2));
