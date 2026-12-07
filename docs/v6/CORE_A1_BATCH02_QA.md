# QA R2 A1 batch02

Versi0.5.13; branch v6/core-a1-batch02. Baseline main a992d20cba05a97b5e57b6b55c3992c3edd69232 (v0.5.12). Empat dokumen koordinator31-Kosakata-A1-Batch02 dibaca. Fase hanya translation_id/example/pos25 target rank26-50, tanpa perubahan perilaku UI/Tambah10/Lab/importer/tema atau batch01.

## Editorial, baseline dan sumber

Sonnettia menyusun materi orisinal. Terriya v1:24 pass,1 revise pada penjelasan would; arti direvisi persis menjadi pertanyaan sopan,24 lainnya tetap. Terriya v2 kemudian25/25 dan Astraiya independen25/25 pada SHA256 yang sama:24e74b978563f4e513d71a50f4ffe6cc5cca58db1d67307b6782cfe51b3e84d1. Laporan perword di docs/v6/core-a1-batch02; approval/per-entry metadata di data/core-a1-batch02. Raw reviewed-draft mempertahankan byte historis dan LF dipatok; label pending historis tidak berarti boleh dipakai tanpa approval. Generator memeriksa hash, keputusan dan laporan25/25.

All dipakai sebagai adverb extent; which/more sebagai determiner, would dalam pertanyaan sopan. Saran opsional get tidak mengubah materi yang telah lulus. Definisi EN existing say kurang idiomatis, who bersusunan janggal, see menyederhanakan see vs look at dicatat reviewer dan dilaporkan ke koordinator SEBELUM koreksi apa pun; semuanya tetap pada batch02. Tidak ada klaim CEFR tervalidasi, cakupan semua makna/forms, legal review atau deteksi orisinalitas independen.

Sumber existing NGSL1.2, Browne/Culligan/Phillips, https://www.newgeneralservicelist.com/new-general-service-list ; CC BY-SA4.0 https://creativecommons.org/licenses/by-sa/4.0/ . Arti/sense/POS terpilih/contoh merupakan adaptasi orisinal, bukan salinan contoh kamus. Atribusi dan perubahan ditandai di artefak.

Produksi hanya2 SELECT read-only:51 core entries rank1-51 untuk baseline batch01/target/batas halaman, serta agregat A1. Hasil:500 A1,25 enriched saat audit dan25 target26-50 seluruh ID/example/POS NULL. Targetword/rank dan expected/preserve di artefak cocok dengan data terbaru. Setelah patch batch02 dipublikasikan koordinator, cakupan menjadi50/500 A1, bukan500 lengkap. Tidak mengklaim50 sudah live dalam laporan ini.

## SQL guarded

Forward/reverse ada di supabase/content-patches/core-a1-batch02-{forward,reverse}.sql. Tidak dijalankan otomatis saat deploy. Satu transaksi,25 distinct target exact, keputusan/hash kedua reviewer, expected old values, band/level/definition_en/forms/theme, row lock dan affected count. SQL hanya SET translation_id/example/pos. SELECT BEFORE/AFTER disediakan; snapshot lokal juga disimpan. Semua mismatch gagal tertutup dan rollback seluruh batch. Reverse CAS mensyaratkan published values exact dan menolak edit admin berikutnya.

Tidak mengubah definition_en, rank/level/forms/theme, batch01 atau vocabulary/SRS pengguna. Tidak menjalankan importer generik atau patch produksi. Rawdata baseline tidak memuat profil/vocabulary/auth pribadi.

## Hasil per skenario

| Skenario | Hasil |
| --- | --- |
| Editorial |25/25 Terriya lalu25/25 Astraiya, hash sama, sense/POS/ID/contoh tidak kosong; tidak ada perubahan EN. |
| SQL target/preservasi | Tepat25 rank26-50 enriched; seluruh field nonsasaran pada target, seluruh batch01 dan semua row non-target termasuk51 identik. |
| Stage/baseline | Missing stage, duplicate word, review pending, hash review salah, content kosong, baseline admin berubah, preserve EN mismatch dan missing target ditolak atomik; seluruh snapshot tetap. |
| Kegagalan/rollback | Trigger gagal di tengah update membatalkan seluruh perubahan. Reverse mengembalikan baseline lengkap. Reverse setelah edit admin dan forward replay ditolak tanpa overwrite. |
| Per level dan batas halaman | Browser membaca ID+EN+contoh setiap target26-50; rank50 terlihat di halaman1, rank51 di halaman2 memakai EN tanpa ID. Pagination50 dan500 total tetap; tanpa horizontal overflow atau pageerror. |
| Tambah10 data baru | Server action asli menyalin ID+contoh batch02, EN fallback bila ID kosong. Ownership-read error tanpa write; write error bukan sukses. |
| Duplicate/replay/race/SRS | Dua pemanggil SQL lokal pada kandidat sama menghasilkan actual added10 dan0; replay exact duplicate0. Seluruh row pengguna termasuk definition/mastery/jadwal/interval/repetition/efactor/id tetap. Synthetic went membuat go dilewati tanpa overwrite. Unit existing juga menguji collision parsial5. |
| SDK | Supabase client asli memakai fetch palsu; header resolution=ignore-duplicates dan return=representation terverifikasi. Tidak ada jaringan nyata pada uji SDK. |
| Konsumen read-only | Helper Lab memilih10 kata baru dan menyusun sesi; Kata hari ini memakai ID/contoh. Endpoint simpan Lab tidak dijalankan pada akun nyata. |
| Batas latihan | Helper cloze lama tidak mengenali went sebagai go; itu tetap keterbatasan, bukan diperbaiki. Contoh tidak dipaksa menjadi bentuk janggal. |

Tambah10 bukan idempotency-key endpoint baru: klik berikutnya dapat mengambil10 berikutnya jika masih tersedia. Bukti replay menjamin exact key tidak di-overwrite dan count aktual, bukan janji bahwa permintaan tanpa request-id tidak akan maju.

## Pemeriksaan dan reproduksi

- 43/43 pemeriksaan SQL+server actions asli dengan PGlite lokal.
- 321/321 pemeriksaan browser HTTP mock;16 PNG375/1280 terang/gelap: enriched,rank50,rank51,page2. Screenshot375 gelap rank50 dan1280 terang rank51 diperiksa visual.
- Unit73/73 berkas; typecheck/build exit0. Lint232 error+95 warning tetap232+95, diagnostic baru0; lint penuh masih gagal karena baseline. Tidak menambah tes literal berulang untuk batch baru.

Bukti C:/Users/atrione/OpenBot/Shared/lll-alur-v6/hasil/core-a1-batch02-qa . Dari worktree:

```powershell
node scripts/generate-core-a1-batch02-patch.mjs
node ../core-a1-batch02-qa/integration.cjs .
node scripts/run-tests.mjs
node ../core-a1-batch02-qa/browser.cjs
```

Skrip integrasi memakai TypeScript/PGlite pada path lokal eksplisit; satu engine/koneksi, Promise.all callers BUKAN PostgreSQL multi-connection stress. Skema fixture berisi field yang dipakai, bukan seluruh policy/trigger produksi. Browser membutuhkan Next lokal3125 dan Supabase HTTP mock54323, seluruh akun/JWT@example.test sintetis. Tidak menggunakan credential/login/takeover produksi. Saat percobaan pertama server belum siap; setelah readiness dikonfirmasi browser diulang hingga lulus. Ini bukan kegagalan aplikasi. Worker PWA hasil dev/build dipulihkan dan file Workbox hasil build dibuang, tanpa perubahan kode PWA.

File utama: laporan/review/content-v1/v2, production-baseline-readonly.json, production-baseline-1-51.json, production-counts-readonly.json, baseline-queries.sql, integration.cjs/log/results, sql-before/after.json, sdk-insert-mode.json, unit/tsc/build/lint log, browser.cjs/results+16 PNG, cleanup-sql.json dan servers-stopped.json. Field expected/preserve serta dua review dalam repo merupakan bagian audit, bukan profil pengguna.

## Cleanup dan batas publikasi

SQL LOKAL akhir auth.users/profiles/vocabulary/lesson_progress/core_words0; seluruh fixture dibersihkan finally dan engine ditutup. HTTP mock overrides kosong; browser/context/server uji ditutup. Produksi tidak ditulis, akun uji produksi tidak dibuat, data pribadi tidak dibaca; tidak ada klaim SQL cleanup produksi. AI aplikasi/email/biaya0.

Patch produksi dan merge belum dilakukan. Koordinator meninjau, memasang patch dan memverifikasi25 target sebelum/selepas, preservasi batch01 dan field lain. Preview build dipantau setelah push. Belum diuji: login Preview, perangkat fisik/Safari/Firefox, AI/TTS nyata, SQL koneksi independen, audit legal/orisinalitas. Tidak memperbaiki pool700/saved300, homograf/forms, endpoint simpan Lab, tema/importer generik, dan tidak memulai batch03/A2/R3-R6/OAuth.
