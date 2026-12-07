# QA Kosakata A1 batch03 ? v0.5.14

Status: implementasi konten dan QA lokal selesai; patch produksi belum diterapkan oleh pelaksana. PR/Preview diisi pada serah-terima setelah push. Cakupan75/500 A1 hanya sesudah publikasi, bukan sekarang.

## Baseline dan scope

Main80527f9282ec976c01a2daadff1d4616529111d9 v0.5.13. Satu SELECT terbaru hanya25 baris public.core_words band51?75, sembilan field lengkap, tanpa baris pribadi; seluruh target A1, ID/example/POS kosong. production-baseline-readonly.json menyimpan hasil itu. Query: SELECT word, band, cefr_estimate, pos, example, definition_en, translation_id, theme, forms FROM public.core_words WHERE band BETWEEN51 AND75 ORDER BY band, word (lihat baseline-query.sql untuk SQL yang dapat dijalankan).

Target: what, up, some, other, out, good, people, year, take, no, well, because, very, just, come, could, work, use, than, now, then, also, into, only, look. Hanya translation_id/example/pos25 target dan definition_en up/some/could berubah. EN22 lain, rank/level/forms/theme serta batch01?02 identik.15 scope perilaku dilindungi dengan git diff tanpa perubahan (unchanged-scope.json); perubahan help/APP_DOCS hanya dokumentasi.

## Editorial dan persetujuan

Hash final reviewed-draft.json/draft-v3.json: a34db44238307e2952a4c25f4cdbce906a8ee7ffd6ed99e36bf26e308e31f1ff. Terriya25/25 lalu Astraiya25/25 pada bytes sama. Report/reviewer/tanggal/per-word decisions terkait melalui approval.json; identitas bukan tanda tangan kriptografis. approved-content.json memuat metadata final; pending flags di immutable reviewed draft adalah riwayat, bukan keputusan import.

V1 Terriya22pass3revise; v2 memperjelas some dan antecedent then,24pass1revise could. User menyetujui EN could tepat ?used to express an ability in the past?, diteruskan Cloud pesan5f7f24f0-8302-4f85-9f2c-ad24fc208f54 dengan kata ?Setuju, perbaiki?. Adendum koordinator05 kini DISETUJUI; salinannya terlampir. Reviewer mencatat label usulan yang dibaca sebelumnya; tidak mengklaim verifikasi otorisasi independen. Good/excellent backlog tidak dikoreksi.

Konten baru ditulis Sonnettia, tidak menyalin contoh kamus. Daftar/EN/forms sumber NGSL1.2 Browne/Culligan/Phillips; adaptasi berlisensi CC BY-SA4.0 dan atribusi/link ada di data/core-a1-batch03/README.md. Tidak ada audit hukum/originality-detector independen atau validasi empiris CEFR.

## Hasil per skenario

|Skenario|Hasil|Bukti|
|---|---|---|
|Editorial25 target/sense/POS/ID/EN/example|Terriya25/25 dan Astraiya25/25; hash sama|review-terriya-v3.md, review-astraiya-v3.md|
|SQL exact25, CAS/locks/count/review/hash|Lulus; missing/duplicate/unreviewed/hash/content/baseline drift menolak atomik; salah EN up/some/could masing-masing menolak|integration-results.json, integration.cjs|
|Rollback/preservasi|Injected mid-update failure rollback; full reverse restores baseline; reverse sesudah edit example dan masing-masing EN3 ditolak;22EN/batch01?02/nontarget tetap|sql-before.json, sql-after.json;57/57 checks keseluruhan SQL/action|
|Browser HTTP mock375/1280 terang/gelap|333/333; seluruh25 ID+EN+example, no overflow/pageerror, halaman2, batas50/51/75/76, pagination return dan rank51 fallback sebelum patch|browser-results.json;20PNG|
|Tambah10 existing action|ID+contoh tersalin; ownership error zero write, insert error jujur; duplicate/replay dan seluruh row/SRS existing terjaga;2caller race actual10/0; owned took melewati take; EN fallback; actual SDK Prefer ignore-duplicates+representation|integration-results.json, sdk-insert-mode.json|
|Regresi Lab/Kata hari ini|Read-only selection/session/daily consume enriched material; irregular cloze limit tetap dicatat|integration-results.json;73/73 existing unit|
|Typecheck/build/lint|tsc0; Next webpack build0; lint232error95warning baseline dan current,0 temuan baru; lint penuh tetap nonzero baseline|tsc-exit.txt, build-exit.txt, build-mock.log, lint-comparison.json|

Tidak menambah tes literal berulang. Generator offline dan guard diuji pada PGlite lokal. Promise.all memakai dua caller action dengan read barrier, satu engine/connection, bukan stress beberapa koneksi PostgreSQL produksi. Mock action membatasi pool target agar deterministik; fixture SQL memuat76 snapshot/core sebelumnya +1 synthetic A2. Browser500 A1 memakai audit historis, overlay batch01?02 dan SELECT target terbaru serta proposed batch03. Boundary76 adalah snapshot publik historis, bukan SELECT produksi baru. Fixture sudah ditandai lokal/sintetis, bukan data pengguna.

## Kegagalan browser, akar masalah, perbaikan

Percobaan pertama: build tanpa env mock membuat browser client gagal dengan error Supabase URL/API key required; konfigurasi dummy hanya lokal diberikan pada rebuild. Tidak menghubungkan akun nyata.

Percobaan berikutnya:332 checks tampilan lulus, kemudian assert no pageerror gagal; entry uncaught hanya assert yang sama, bukan bug kedua. Error asli: Cannot read properties of undefined (reading 'waiting'). URL http://localhost:3125/vocabulary/core?level=A1 ; stack TypeError pada http://localhost:3125/_next/static/chunks/6058-fbf6d435e995ae9c.js:31:11310. Harness sebelumnya memaksa serviceWorkers block saat bundle PWA mendaftar service worker; saat block registrasi tidak menghasilkan registration untuk akses waiting. Reproduksi terkontrol pada build/URL sama: block menghasilkan error itu; allow menghasilkan errors[]. Bukti pwa-harness-diagnostic.json + pwa-diagnostic.cjs. Perbaikan hanya harness memakai serviceWorkers allow di browser context lokal baru; tidak mengubah aplikasi, tidak menyaring error atau mematikan assert. Full rerun333/333 termasuk assert yang sama no pageerror. Hasil gagal asli disimpan browser-first-failure.json dan browser-sw-blocked-results.json, bukan dihapus.

## SQL rollout

Generator scripts/generate-core-a1-batch03-patch.mjs tidak terhubung DB. Memeriksa bytes hash, target25, kedua laporan/decisions, exact proposed fields dan tiga EN expected/proposed. Forward/reverse di supabase/content-patches/ masing-masing satu transaksi, lock25, exact target/count, expected-old dan preserved field, affected25, SELECT BEFORE/AFTER. SET EN hanya tiga exception; lainnya tetap. Reverse CAS menolak edit admin kemudian. Jangan rerun importer. Koordinator meninjau/pasang patch terpisah sebelum mengklaim publikasi; pelaksana tidak menjalankan patch produksi/merge/deploy manual.

Reproduksi lokal: node scripts/generate-core-a1-batch03-patch.mjs ; node <QA>/integration.cjs <worktree> ; node scripts/run-tests.mjs ; node node_modules/typescript/bin/tsc --noEmit ; node node_modules/next/dist/bin/next build --webpack (env dummy mock). Browser membutuhkan server Next3125 dan HTTP mock54323. Tidak menyertakan secret nyata.

## Cleanup dan batas

PGlite finally: auth.users0, profiles0, vocabulary0, lesson_progress0, core_words0; DB ditutup. Bukti cleanup-sql.json adalah SQL LOKAL, bukan produksi. Tidak membuat akun/data produksi; hanya SELECT core25, tidak ada alasan menghapus data user. HTTPmock overrides{}, browser contexts ditutup, port3125/54323 listener0, proses server milik sesi dihentikan (servers-stopped.json).20PNG:375/1280 ? light/dark ? rank50/rank51/rank75/rank76/rank51-fallback. Inspeksi visual375-dark-rank75 dan1280-light-rank51 sesuai, tidak terpotong horizontal.

Panggilan AI aplikasi0, email0, produksi write0, biaya panggilan0. Tidak login Preview/takeover; tidak menguji perangkat fisik/Safari/Firefox, AI/TTS nyata, multi-connection DB/RLS produksi. Build memperingatkan workspace-root lockfile, Browserslist usang dan ::highlight; tidak diperbaiki di fase konten. Lint baseline belum bersih. Dukungan infleksi semua format Lab dan forms lintas sense tetap batas lama. Tidak mulai batch04/A2/R3?R6/OAuth.

## Artefak ditulis

Repo: data/core-a1-batch03 (draft/approved/baseline/approval/README), generator, forward/reverse, docs/v6/core-a1-batch03 (dua review+adendum), laporan ini, README EN/ID, CHANGELOG, package/lock0.5.14, FAQ/APP_DOCS, scoped LF rule. Tidak ada manifest plugin/dependency/perilaku baru. Folder QA di Shared memuat draft/review/fixture/scripts/logs/screenshots/cleanup/hashes/archive; local build .next dan junction node_modules di worktree. Generated service worker/workbox dikembalikan/dihapus sesudah uji, bukan perubahan produk.
