# QA Kosakata A1 batch04 ? v0.5.15

Status: materi dan QA lokal selesai; tidak dipublikasikan ke produksi oleh pelaksana. PR/SHA/Preview final dicatat pada serah-terima setelah push. Cakupan100/500 A1 baru berlaku setelah koordinator menerbitkan patch.

## Baseline, sumber, scope

Main9c9c656cfa8142a7d4e943b1ac2aaf8325b5e9ec v0.5.14. Satu SELECT terbaru Supabase4 ntrhewuzyjnzjoareere hanya25 core_words rank76?100, sembilan field lengkap (baseline-query.sql dan production-select-raw.json). Tidak membaca baris pribadi. ID/example/POS kosong25/25, EN lengkap25/25. Snapshot target dipakai expected-old CAS; pembaca produksi sesudahnya harus tetap memverifikasi drift sebelum publikasi.

Target: want,give,first,new,way,find,over,any,after,day,where,thing,most,should,need,much,right,how,back,mean,even,may,here,many,such. Hanya translation_id/example/pos25 target dan definition_en right/even/most/back berubah; EN21lain/rank/level/forms/theme dan batch01?03 tetap.18 protected scope git diff identik, termasuk runtime UI/Tambah10/Lab/Kata hari ini/importer, prior data dan SQL patches. Perubahan help/APP_DOCS hanya dokumentasi.

Konten orisinal Sonnettia, satu sense sesuai PRD; NGSL1.2 Browne/Culligan/Phillips diberi atribusi dan adaptasi CC BY-SA4.0 pada data/core-a1-batch04/README.md. Kamus tidak disalin sebagai contoh/dataset. Tidak ada audit hukum/originality-detector independen atau validasi CEFR empiris. Existing forms bisa lintas POS/sense dan tetap dipertahankan.

## Dua review dan keputusan editorial

Immutable draft-v3/reviewed-draft SHA256:26bce4b3a0ef015ae639c84a7935705a3df946e218c7ad809f3559c6becc9a9a. Terriya25/25, lalu Astraiya25/25, hash sama. approval.json mengaitkan per-word keputusan, laporan, reviewer/tanggal/hash. reviewed-draft.json mempertahankan pending flags sebagai sejarah draft; approved-content.json dan approval.json adalah keputusan final. LF dipin agar hash tidak berubah saat checkout Windows. Identitas didukung laporan/koordinator, bukan tanda tangan kriptografis.

V1 Terriya22pass3revise: new,most,back. New ID dibatasi belum lama dibuat/dibangun; most ID dan EN serta back EN diperbaiki. User menyetujui ENmost/back dengan ?Setuju, perbaiki?, diteruskan Cloud6552ad8d-cc4d-450b-8948-a08833cd7c43; adendum05 DISETUJUI disalin di docs/v6/core-a1-batch04 dan QA. ENmost tepat ?the greater part of a group or amount?; ID ?sebagian besar; lebih dari separuh kelompok atau jumlah yang dimaksud?. ENback tepat ?returning to an earlier place or position?. Right/even telah diizinkan brief awal.21 EN lain tidak dikoreksi. Optional after wording dari Astraiya tidak wajib; materi final tidak diubah sesudah hash review. Reviewer tidak memverifikasi pesan user asli secara langsung, implementasi, produksi, lisensi atau orisinalitas independen.

## Hasil per skenario

|Skenario|Hasil|Bukti|
|---|---|---|
|Editorial25/sense/POS/ID/EN/example|Terriya25/25 lalu Astraiya25/25 hash sama, tidak ada revisi wajib tersisa|review-terriya-v3.md, review-astraiya-v3.md|
|SQL guard/CAS/atomisitas|Target exact25; missing/duplicate/unreviewed/hash/incomplete/baseline conflict menolak tanpa perubahan; salah expected ENmasing-masing4 menolak|integration-results.json dan integration.cjs|
|Rollback/reverse/preservasi|Injected mid-update failure rollback; full reverse kembali baseline; reverse setelah edit example atau masing-masing EN4 ditolak; EN21/batch01?03/non-target identik|sql-before.json, sql-after.json, sql-field-integrity.json;62/62 checks SQL/action total|
|Browser HTTPmock375/1280 terang/gelap|333/333, no pageerror/overflow, semua25 ID+EN+contoh, halaman2, batas75/76 dan100/101, returnpagination dan prepatch76fallback|browser-results.json;20PNG|
|Tambah10/action existing|ID+contoh tersalin; ownership error tidak menulis; insert error jujur; duplicate/replay seluruh saved row/SRS terjaga; race2caller actual10/0; owned gave melewati give; ENfallback; SDK ignoreDuplicates+representation|integration-results.json, sdk-insert-mode.json|
|Regresi konsumen|Lab select10/plan dan Kata hari ini read-only consume enriched material; cloze irregular limit tetap;73/73 unit existing|integration-results.json, unit.log dan unit-exit.txt|
|Typecheck/build/lint|TypeScript exit0; webpack build selesai dan BUILD_ID/route summary tersedia; final command exit disimpan. Lint232error95warning sama baseline,0temuanbaru; full lint masih nonzero baseline|tsc-exit.txt, build.log, build-final.log, build-final-exit.txt, lint-comparison.json|

Tidak menambah tes literal berulang. SQL/action memakai PGlite satu engine/connection. Dua caller dengan read barrier dan Promise.all bukan beberapa koneksi DB produksi. HTTPbrowser fixture500A1 berasal audit publik historis, overlay batch01?03 approved dan SELECT25 target terbaru, proposedbatch04. SQL fixture101core+1syntheticA2; boundary101 snapshot historis, bukan SELECT baru. Ini mock/local, bukan keadaan profil nyata atau bukti produksi.

## Pengaman SQL dan reproduksi

Offline generator scripts/generate-core-a1-batch04-patch.mjs memeriksa exact25 target, hash reviewed bytes, kedua laporan/perword decisions, exact proposed fields dan expected/proposed empat EN. Forward/reverse masing-masing satu transaksi, row lock target urut, count25, expected-old CAS semua field dan preserved EN21/forms/theme/rank/level, affected25, SELECT BEFORE/AFTER. EN SET hanya right/even/most/back; bukan rewrite ENlain. Reverse mensyaratkan nilai published persis dan menolak edit admin baru. Koordinator meninjau dan memasang patch; build/deploy tidak menjalankannya. Jangan rerun importer lama atau menyentuh vocabulary/SRS untuk publikasi.

Reproduksi: node scripts/generate-core-a1-batch04-patch.mjs; node <QA>/integration.cjs <worktree>; node scripts/run-tests.mjs; node node_modules/typescript/bin/tsc --noEmit; node node_modules/next/dist/bin/next build --webpack. Build browser memakai URL http://127.0.0.1:54323 dan dummy test keys, bukan secret nyata; Next3125 dan mock54323. Browser serviceWorkers allow, semua pageerror disimpan beserta URL/stack dan assert errors.length===0 tetap aktif. Tidak ada error browser pada batch04, tidak ada filtering/assert dilemahkan. Build pertama detached selesai tetapi exit code tidak terekam oleh Get-Process; build final diulang dengan shell exit capture untuk bukti numerik. Ini perbaikan pencatatan, bukan perubahan aplikasi.

## Screenshot, cleanup, batas

20PNG:375/1280 ? light/dark ? rank75/rank76/rank100/rank101/rank76-fallback. Dua diperiksa visual:375-dark-rank100 dan1280-light-rank76, teks/pagination terbaca tanpa overflow. Tidak ada perubahan layout.

PGlite finally SQL:auth.users0,profiles0,vocabulary0,lesson_progress0,core_words0; DB ditutup (cleanup-sql.json). Ini bukti SQL LOKAL; tidak mengklaim SQL cleanup produksi. Tidak membuat akun/data produksi atau membaca data pribadi, hanya SELECT25core. HTTP overrides{}, browsercontexts/browser closed, server milik sesi dihentikan dan port3125/54323 listener0 (servers-stopped.json). AIaplikasi0,email0,DBwriteproduksi0,biayapanggilan0. Tidak login/takeover atau menghapus data user.

Batas: perangkat fisik/Safari/Firefox, login Preview, real AI/TTS, multi-connection PostgreSQL/RLS produksi tidak diuji. Forms lintas sense, Lab pool/importer/homograf/dukungan irregular seluruh latihan tetap batas lama, bukan selesai pada fase ini. Build masih memperingatkan workspace-root lockfile, Browserslist dan ::highlight; lint baseline belum bersih. Tidak mulai batch05/A2/R3?R6/OAuth.

## Berkas ditulis

Repo: data/core-a1-batch04 (baseline/draft/approved/approval/README), docs/v6/core-a1-batch04 (dua review+adendum approved), generator, forward/reverse SQL, laporan ini; README EN/ID, CHANGELOG, FAQ/APP_DOCS dan package/lock0.5.15, scoped LF rule. Tidak ada manifest plugin/dependency/runtime baru. Folder QA Shared memuat rawSELECT/draft/reviews/fixtures/harness/scripts/logs/20screenshots/cleanup/checksum/archive. Local .next dan node_modules junction di worktree; generatedSW/workbox dikembalikan/dihapus sesudah uji. Git fetch hanya metadata remote-tracking.
