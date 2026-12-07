# QA Kosakata A1 batch06 ? v0.5.17

Status: dua review final lulus; materi/patch content-only dan pengujian lokal selesai. Tidak DBwrite produksi atau merge. PR/SHA/Preview final ditambahkan pada laporan eksternal setelah push.150/500 A1 hanya sesudah publikasi koordinator.

## Baseline, scope, review

Main b41839c45226e1ef6f1d1db91447472fdad29c66 v0.5.16. SELECT25 public.core_words rank126?150,9field,semuaA1/unik/IDexamplePOSkosong/ENlengkap; baseline-query.sql dan production-baseline-readonly.json. Tidak data pribadi. Target leave,number,both,own,part,point,little,help,ask,meet,start,talk,something,put,another,become,interest,country,old,each,school,late,high,different,off.

Update hanya ID/example/POS25 dan ENnumber/high/talk persis PRD: ?a value used for counting or measuring?; ?extending a long way above the ground?; ?communicate with someone by speaking?. EN22lain/rank/level/forms/theme/batch01?05 tetap.24 protected scopes runtime/UI/Tambah10/Lab/importer/prior artifacts identik (unchanged-scope.json); SQL actual fieldchanges diperiksa (sql-field-integrity.json).

Terriya25/25 kemudian Astraiya25/25 hash b0a490ab569d8a46a8f62d1f2d0cf3c8c05367de4d50e842e7cc7e34e5f2036c. Tidak perubahan konten setelah review. Own adjective possessive+own+noun,startnoun,interestverb,askmeminta,schoolgedung,lateakhirperiode,offadverbparticle sesuaiPRD. Putted tidak diajarkan sebagai pastput,forms tetap backlog. User ?Setuju, terapkan? via Cloud5e18ef38, PRD DISETUJUI. Laporan dua reviewer/tanggal/perword/hash disimpan docs/v6/core-a1-batch06. Reviewdraft pendingflags riwayat,approval.json/approved-content.json mengikat keputusan final; LF dipin. Laporan bukan tanda tangan kriptografis atau approval implementasi/publikasi.

Materi orisinal Sonnettia; NGSL1.2 Browne/Culligan/Phillips atribusi/adaptasi CC BY-SA4.0 dengan URL di data/core-a1-batch06/README.md. Tidak salin contoh kamus. Tidak mengklaim audit hukum/originality-detector atau validasi CEFR empiris.

## Skenario dan bukti

|Skenario|Bukti hasil|
|---|---|
|Editorial25|Dua review25/25hashsama,review-terriya-v1.md dan review-astraiya-v1.md|
|SQL exact25/guard|Missing/duplicate/unreviewed/hash/incomplete/preservedENdrift dan expected3ENsalah menolak atomik; integration-results.json|
|Rollback/reverse|Injected midupdatefailure rollback; fullreverse restoresbaseline; reverse sesudah editexample atau masing-masing3EN menolak; EN22/batch01?05/nontarget tetap. SQL/action total60/60, sql-before/after dan fieldintegrity|
|Tambah10/action|ID+examplecopy,ownershiperrorzero writes,inserterror,duplicate/replay seluruhsavedrow/SRS unchanged,2caller raceactual10/0,ownedmet skipsmeet,ENfallbackdanSDKignoreDuplicates+representation;integration-results.json|
|Browser375/1280lightdark|333/333 lulus;25ID+EN+example halaman3,batas125/126/150/151,fallbackprepatch126,paginationreturn,nooverflow/pageerror;20PNG dan browser-results.json|
|Regresi|Lab selection10/plan,Katahariini read-only,irregularcloze limit;73/73 berkasunit lulus;unit.log|
|Umum|TypeScript/build exit0,unitexit0,lintbaseline/current232error95warning0newfindings;finalcounts/exitdiverifikasi sebelumserahterima|

Final60SQL/action,73unit,333browser lulus;tsc/buildexit0. Screenshot375-dark-rank150 dan1280-light-rank126 diperiksa visual,teks/pagination terbaca tanpa overflow. LatestSELECT25 recheck0mismatch. Rawhasil menjadi bukti final. PGlite satu engine/connection;Promise.all dua actioncaller+readbarrier bukan uji DBmultikoneksi produksi. SQLfixture151core+1syntheticA2;browser500A1 berasal audit historis dengan approvedbatch01?05+SELECT25targetbaru+proposed06. Boundary151 historis,bukan SELECTtambahan. Tidak menambah tes literalberulang atau menggunakan profilnyata. Serviceworkersallow,pageerrormessage/URL/stack ditangkap,assert errors.length===0 utuh tanpa filter.

## Pengaman dan reproduksi

Generator offline memverifikasi reviewedbytes/reports/perworddecisions,exact25word/proposedfields;SQLforward/reverse satu transaksi,rowlocksurut,count25,CAS expectedold/preservedtermasuk3EN,affected25,SELECTBEFORE/AFTER. ENSET hanya3exceptions. Reverse menolak editadminbaru. Koordinator review/apply terpisah;build/deploy tidak menerbitkan data. Jangan rerun importer atau menulis vocabulary/SRS.

Reproduksi node scripts/generate-core-a1-batch06-patch.mjs;node <QA>/integration.cjs <worktree>;node scripts/run-tests.mjs;node node_modules/typescript/bin/tsc --noEmit;node node_modules/next/dist/bin/next build --webpack. Dummyenv localhost54323/synthetic keys,Next3125,mock54323 dan browser.cjs;tidak secret nyata.

## Cleanup, screenshot, batas

CleanupSQLlokal dalamfinally:auth.users/profiles/vocabulary/lesson_progress/core_words masing-masing0,DBditutup. Ini bukan cleanup produksi. HTTPoverrides{},browsercontexts/browserclosed,servermiliksesidihentikan,ports3125/54323listener0:servers-stopped.json. Tidak akun/data produksi dibuat;tidak menghapusdatauser. AIaplikasi0/email0/biaya0/productionwrites0,tanpalogin/takeover.

20PNG375/1280?light/dark?rank125/rank126/rank150/rank151/rank126fallback. Perangkatfisik/SafariFirefox/Previewlogin/realAI-TTS/multikoneksiPostgres/RLSproduksi tidak diuji. Forms lintassense/homograf/Labpool/importer/semuairregularcloze tetap bataslama. Buildwarnings workspace-root/Browserslist/::highlight dan lintbaseline tidak dibetulkan. Tidak batch07/faselain.

Repo ditulis:data/core-a1-batch06,dua reviewdocs,generator,SQLforwardreverse,laporan,READMEEN/ID,CHANGELOG,FAQAPPDOCS,package/lock0.5.17,LF rule. Tidak manifest/dependency/runtimebaru. SharedQA menyimpanbaseline/draft/reviews/fixtures/harness/logs/20PNG/cleanup/checksumZIP. .next/node_modulesjunction lokal,metadata gitfetch;generatedSW/workbox dipulihkan/dihapus setelahtes.
