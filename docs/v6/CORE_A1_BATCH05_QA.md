# QA Kosakata A1 batch05 ? v0.5.16

Status: materi disiapkan setelah persetujuan user dan dua review. Pelaksana tidak menerbitkan patch produksi atau merge. PR/SHA/Preview ditambahkan ke laporan eksternal sesudah push. Progres125/500 A1 hanya berlaku sesudah publikasi koordinator.

## Baseline dan materi

Main d6d1ef7e0d5042783454e44b6861324c464102ac v0.5.15 diperiksa git fetch. SELECT terbaru25 public.core_words rank101?125, sembilan field lengkap tanpa data pribadi; baseline-query.sql dan production-baseline-readonly.json.25target unik semuaA1, ID/example/POS kosong25, EN lengkap25. Target: last,child,tell,really,call,before,company,through,down,show,life,man,change,place,long,between,feel,too,still,problem,write,same,lot,great,try.

Hanya ID/example/POS25 dan EN4 yang disetujui: child ?a young person who has not yet become an adult?; last ?the most recent one before the current one?; too ?more than is wanted or suitable?; problem ?something that is difficult to deal with or causes trouble?. EN21 lain/rank/level/forms/theme/batch01?04 preserved. Life uncountable kolektif, place verb, before adverb tanpa objek, lot noun dalam a lot of; sense lainnya mengikuti PRD, tidak diubah setelah review.21 protected scopes runtime/UI/Lab/importer/prior data+patches tidak berubah.

PRD/Implementation Plan koordinator kini DISETUJUI; persetujuan ?Setuju, terapkan? diteruskan Cloud65e36b85 dan instruksi lanjut e19643ef. Dua review tidak diulang karena konten sama. Terriya25/25 lalu Astraiya25/25 hash f2b1c49d560f3ada5bd036ab29b9f2fdad9b415aa37fcb5425ad4809d2720670. Review reports dengan reviewer/tanggal/perword keputusan tersimpan di docs/v6/core-a1-batch05 dan QA. Approval.json mengikat bytes yang dipinLF; reviewed draft pending flags adalah riwayat, approval.json/approved-content.json metadata final. Identitas bukan tanda tangan kriptografis.

Konten orisinal Sonnettia, NGSL1.2 Browne/Culligan/Phillips diatribusi dan adaptasi CC BY-SA4.0 dicatat dengan URL di data/core-a1-batch05/README.md. Tidak menyalin contoh kamus. Tidak mengklaim audit hukum/originality-detector independen atau validasi CEFR empiris. Reviewer menilai konten, bukan implementasi/DB produksi/publikasi.

## Hasil per skenario

|Skenario|Hasil/bukti|
|---|---|
|Editorial25|Dua review25/25 hash sama; review-terriya-v1.md dan review-astraiya-v1.md|
|SQLguard|63/63 SQL/action total; missing/duplicate/unreviewed/hash/incomplete/preservedENdrift/fourENexpected conflict menolak atomik|
|Rollback/preservasi|Injected mid-update failure rollback; reverse restores full baseline; reverse setelah editexample dan4EN masing-masing ditolak; EN21 dan batch01?04/nontarget tetap; sql-before/after, sql-field-integrity.json|
|Tambah10|Actual race10/0, duplicate/replay seluruh savedrow/SRS unchanged, ownershiperrorzero write, inserterror, ID/examplecopied, ownedtold skipstell, ENfallback memuat ENpublished; actual SDK ignoreDuplicates+representation. integration-results.json|
|Browser|333/333 lulus,375/1280 terang/gelap; seluruh25 ID+EN+contoh di halaman3;100/101/125/126, paginationreturn, prepatch101fallback; nooverflow/pageerror. browser-results.json dan20PNG|
|Regresi|Lab selection10/plan dan Kata hari ini consume data read-only; irregular cloze limit dicatat. 73/73 berkas unit lulus (scripts/run-tests.mjs)|
|Umum|TypeScript/build exit0, logs tersimpan; lint232error95warning baseline/current,0newfindings. tsc-exit/build-exit/unit-exit dan lint-comparison.json|

Hasil final:63SQL/action,73unit,333browser lulus; raw result terlampir. Screenshot375-dark-rank125 dan1280-light-rank101 diperiksa visual, teks terbaca tanpa overflow. Latest SELECT25 dicocokkan lagi sesudah lanjut dan0mismatch (baseline-recheck.json). Tidak menambah tes literal berulang. SQL memakai PGlite satu engine/connection, Promise.all dua caller dengan read barrier, bukan stress DB multikoneksi produksi. SQLfixture126core+1syntheticA2; HTTP500A1 berasal audit historis dengan batch01?04 approved+SELECT25target terbaru+proposed05. Boundary126 historis, bukan SELECT tambahan. Tidak memakai profil nyata.

## Dua kegagalan harness yang diperbaiki

Percobaan pertama gagal preserved EN drift: test lama mengubah preserve.definition_en pada entri0(last), padahal last sekarang ENexception dan CAS memakai expected.definition_en. Target uji diganti ke tell, salah satu21ENpreserved; assertion penolakan dan atomisitas tetap. Percobaan kedua gagal ENfallback: expected masih baseline ENlast lama, padahal fallback harus memakai ENlast published yang baru. Expected diganti after[0].definition_en. Kode aplikasi/SQL/content tidak diubah untuk meluluskan. Raw kedua kegagalan beserta uncaught stack disimpan integration-first-failure.json dan integration-second-failure.json; keduanya finallycleanup0. Full rerun63/63 lulus. Tidak melewati assert atau menyaring error.

Browser serviceWorkers allow sejak awal, seluruh pageerror message/URL/stack ditangkap dan assert errors.length===0 dipertahankan. Tidak ada app error yang disaring. Raw browser hasil final menjadi bukti.

## SQL rollout dan reproduksi

Offline generator memverifikasi reviewed bytes+reports/decisions, exact25 words dan exact proposedfields. Forward/reverse satu transaksi, locks urut,count25,expected-old/preserved CAS termasuk4EN,affected25,SELECTBEFORE/AFTER. ENSET hanya child/last/too/problem; reverse menolak admin edits kemudian. Tidak menyentuh vocabulary/SRS. Koordinator review/apply terpisah; build/deploy tidak menjalankan patch. Jangan rerun importer.

Reproduksi lokal: node scripts/generate-core-a1-batch05-patch.mjs; node <QA>/integration.cjs <worktree>; node scripts/run-tests.mjs; node node_modules/typescript/bin/tsc --noEmit; node node_modules/next/dist/bin/next build --webpack. Dummy env URL127.0.0.1:54323 dan synthetic keys; HTTPmock54323,Next3125,browser.cjs. Tidak ada secret nyata.

## Cleanup/batas/berkas

Semua SQLfixture auth.users/profiles/vocabulary/lesson_progress/core_words dibersihkan dalam finally; cleanup-sql.json adalah hitungan LOKAL, bukan produksi. Browsercontexts/browser ditutup, overrides{},server sendiri dihentikan/portlistener0 dicatat servers-stopped.json. Tidak membuat data akun produksi; tidak perlu/mengklaim SQLcleanup produksi. AIaplikasi0,email0,productionwrites0,biaya0. Tidak login/takeover atau data pribadi.

20PNG375/1280?light/dark?rank100/rank101/rank125/rank126/rank101-fallback. Perangkat nyata/SafariFirefox/Previewlogin/realAI-TTS/multikoneksiPostgres/RLSproduksi tidak diuji. Forms lintas sense/Labpool/importer/homograf/dukungan irregular tetap batas sebelumnya, bukan selesai. Build warnings workspace-root/Browserslist/::highlight dan lint baseline tidak dibetulkan di fase konten. Tidak mulai batch06/A2/R3?R6/OAuth.

Repo ditulis: data/core-a1-batch05,reviewdocs,generator,forward/reverse,QA report,READMEEN/ID,CHANGELOG,FAQ/APP_DOCS,package/lock0.5.16,LF rule. Tidak ada manifest/dependency/runtime baru. Shared QA menyimpan rawbaseline/draft/reviews/fixtures/harness/logs/screenshots/cleanup/checksums/ZIP. Local .next/node_modulesjunction,metadata gitfetch; generatedSW/workbox dipulihkan/dihapus sesudah tes.
