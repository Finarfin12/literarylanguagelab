# QA R2 A1 batch01

Versi0.5.12, branch v6/core-a1-batch01, baseline main a4548a82719cf7919ba36389e408af40cbd7b8ac. Cakupan hanya25 entri rank1-25, Per level dan Tambah10. Empat dokumen koordinator30-Kosakata-A1-Batch01 dibaca; tidak menulis ulang spek atau memulai fase lain.

## Editorial dan sumber

Penulis Sonnettia. Terriya memeriksa draftv1:22 pass,3 revise (the/of/but). Contoh the dan arti of/but direvisi persis sesuai masukan;22 lain identik. Draftv2 SHA256 aca4d6cc236cbc64c3db01f4aa04529c3bc0bfcce253bcaabc551cb2c09f66aa kemudian lulus bahasa25/25 dan review independen Astraiya25/25, keduanya7 Desember2026. Laporan perword ada di docs/v6/core-a1-batch01; keputusan terikat hash di data/core-a1-batch01/approval.json dan per entri approved-content.json. Salinan reviewed-draft-v2 mempertahankan byte historis (termasuk status pending draft) untuk audit hash; itu bukan input terbit mandiri. Generator membutuhkan approval dan laporan final yang cocok. .gitattributes mematok LF untuk draft yang di-hash agar checkout Windows tidak mengubah byte review.

Sense/POS/arti/contoh merupakan satu pilihan pembelajaran, bukan seluruh makna lemma/forms. POS adverb untuk as menunjuk as pertama dalam as...as. Saran redaksi sense of dari Astraiya opsional dan tidak mengubah materi yang sudah lulus. Contoh orisinal ditulis penulis; tidak menyalin contoh kamus. Definisi Inggris hanya he dikoreksi menjadi subject pronoun. Orisinalitas tidak diperiksa dengan layanan detektor dan legal review independen tidak dilakukan.

NGSL1.2 oleh Browne, Culligan dan Phillips, https://www.newgeneralservicelist.com/new-general-service-list , CC BY-SA4.0 https://creativecommons.org/licenses/by-sa/4.0/ . Atribusi dan perubahan/adaptasi dicatat di data README dan artefak. A1 adalah band aplikasi, bukan CEFR tervalidasi.

## Perubahan kode dan SQL

Per level membaca translation_id, menampilkan ID utama jika ada, EN pendukung dan contoh; fallback kolom/arti EN tetap. Tambah10 memilih ID nonblank lalu EN, menyalin contoh, gagal tertutup bila ownership-read gagal. SDK upsert dengan ignoreDuplicates:true mengirim resolution=ignore-duplicates, yang berarti INSERT ON CONFLICT DO NOTHING, BUKAN overwrite/DO UPDATE. select(word) mengembalikan insert aktual untuk added. Pesan added0 tidak menyimpulkan seluruh level sudah dimiliki, karena race juga dapat memberi0.

SQL forward/reverse di supabase/content-patches. Koordinator memasang setelah review; tidak dijalankan otomatis oleh build atau deploy. Satu transaksi,25 distinct word tepat, keputusan/hash dua reviewer, baseline target, band/level/forms/theme dan affected count diperiksa. Semua target dikunci. Hanya translation_id/example/pos dan pengecualian EN he di-update. SELECT BEFORE/AFTER ada di patch. Reverse mensyaratkan nilai published exact dan tidak menimpa edit admin berikutnya. Replay forward menolak conflict, bukan menerbitkan ulang.

Baseline data25 target dibaca read-only dari Supabase4 proyek ntrhewuzyjnzjoareere dan cocok25/25 dengan expected/preserve di draft. Tidak memakai id rekaan: primary key word. Tidak mengeksekusi patch produksi atau importer generik. Reverse bukan izin menghapus data pengguna; tidak menyentuh vocabulary sama sekali.

## Hasil per skenario

| Skenario | Hasil |
| --- | --- |
| QA editorial | Terriya25/25 lalu Astraiya25/25 pada hashv2 sama; seluruh keputusan perword tersimpan. Tidak ada placeholder/usulan kosong pada25 approved entries. |
| Patch tepat25 dan field scope | SQL lokal lulus:25 mendapat ID/contoh/POS; hanya EN he berubah, band/level/forms/theme dan entri non-target identik. sql-before.json dan sql-after.json dapat dibandingkan. |
| Baseline salah atau missing | Seluruh transaksi ditolak; snapshot tabel tetap. Target admin yang sudah diisi dan satu target hilang diuji. |
| Stage salah/duplikat/review/hash/konten | Stage24, duplicate word, keputusan pending, hash reviewer salah, contoh kosong dan perubahan EN terlarang ditolak atomik. |
| Kegagalan DB dan reverse | Trigger gagal di tengah UPDATE rollback seluruh batch. Reverse sukses memulihkan baseline lengkap. Reverse setelah edit admin ditolak tanpa overwrite. Forward replay juga ditolak. |
| Per level | Browser membaca25 ID+EN+contoh, he terkoreksi, row26 fallback EN, pagination50 dan page2 tetap; tidak ada horizontal overflow/pageerror. |
| Tambah10 | Auth/level tidak valid ditolak; ownership-error tanpa write; insert-error bukan sukses. ID/contoh dan fallback EN tersalin. Bentuk am milik pengguna membuat be dilewati pada fixture. |
| Duplicate/replay/race/SRS | Dua pemanggil paralel SQL menerima added10 dan0 untuk kumpulan sama. Unit menguji collision parsial5 actual insert. Exact duplicate/replay tidak menimpa definition/mastery/jadwal/interval/repetition/efactor/id pengguna. Seluruh row tersimpan dibandingkan sebelum/sesudah. |
| SDK insert mode | Client Supabase asli dengan fetch lokal palsu memancarkan resolution=ignore-duplicates dan return=representation. Tidak ada permintaan jaringan nyata dari uji ini. |
| Konsumen read-only | Helper Lab asli memilih10 kata ber-ID dan menyusun sesi tanpa crash; helper Kata hari ini memakai ID/contoh. Endpoint simpan Lab tidak diuji/diubah pada data nyata. |
| Batas infleksi | have dengan She has a red bag tetap contoh sah; helper cloze lama mengembalikan null. Tidak mengklaim semua format sudah aktif atau homograf/pool Lab diperbaiki. |

Tambah10 bukan API idempotency-key baru: setelah kumpulan pertama dimiliki, klik berikutnya dapat sengaja mengambil10 berikutnya. Uji replay membuktikan exact duplicate tidak diinsert ulang/di-overwrite dan added aktual, bukan menjanjikan seluruh permintaan tanpa request-id tidak akan maju ke kata berikutnya.

## Pemeriksaan umum

- Route/server actions asli + SQL PGlite:41/41 pemeriksaan.
- Unit:73/73 berkas, termasuk core-add-next baru yang menguji fail-closed, partial actual count, ID/contoh, duplicate/SRS, forms dan EN fallback.
- Browser Playwright fixture HTTP:321/321 pemeriksaan;16 screenshot375/1280 terang/gelap (enriched,he,fallback,page2).
- TypeScript noEmit dan build webpack exit0. Lint baseline232 error+95 warning tetap232+95, diagnostic baru0; lint penuh masih exit1 karena baseline. Perbandingan multiset memakai relative path/rule/severity/headline. Tidak menyebut lint seluruh repo bersih jika baseline masih gagal.
- Browser screenshot375 gelap enriched dan1280 terang he diperiksa visual. UI menggunakan desain existing; tidak menambah tema/menu.
- Worker PWA yang dihasilkan/dihapus dev/build dipulihkan dan artefak Workbox build dibuang; tidak ada perubahan PWA dalam diff.

## Reproduksi dan batas engine

Bukti: C:/Users/atrione/OpenBot/Shared/lll-alur-v6/hasil/core-a1-batch01-qa . Dari worktree:

```powershell
node scripts/generate-core-a1-batch01-patch.mjs
node ../core-a1-batch01-qa/integration.cjs .
node scripts/run-tests.mjs
node ../core-a1-batch01-qa/browser.cjs
```

Integration menggunakan TypeScript dan PGlite lokal pada path eksplisit, satu engine/koneksi; Promise.all memberi dua pemanggil, bukan stress test PostgreSQL multi-connection. Skema fixture memuat field yang dipakai, bukan seluruh trigger/policy produksi. Browser membutuhkan Next lokal3125 dengan Supabase HTTP mock54323; data core baseline500 ditambah usulan25 hanya di memori mock. Tidak mengarahkan skrip ke produksi. Browser memakai JWT sintetis@example.test, bukan akun/login nyata. Raw HTTP mock bukan pengujian RLS/Supabase produksi.

Bukti utama: reviewed artefacts/reports, production-baseline-readonly.json, integration.cjs/log/results, sql-before/after.json, sdk-insert-mode.json, unit.txt, tsc.txt, build.txt, lint-before/after/comparison.json, browser.cjs/results.json,16 PNG, cleanup-sql.json dan servers-stopped.json. Baseline public vocabulary bukan data pribadi.

## Cleanup, rollout dan yang belum diuji

SQL LOKAL akhir auth.users/profiles/vocabulary/lesson_progress/core_words semuanya0, termasuk seluruh fixture core. Engine ditutup finally. HTTP mock overrides dikosongkan, browser/context dan server uji ditutup. Produksi hanya SELECT25 core target, tidak membaca profil/vocabulary/auth pribadi; tidak ada akun produksi dibuat, tidak ada SQL cleanup produksi yang diklaim.

AI aplikasi berbayar0, email0, biaya panggilan0. Kode+patch belum di-merge; patch produksi belum dipasang. Preview build dipantau setelah push dan status akhirnya dilaporkan pada PR. Login Preview/takeover, perangkat fisik/Safari/Firefox, AI/TTS nyata, review legal/deteksi orisinalitas dan stress SQL koneksi independen tidak diuji. Koordinator memverifikasi25 published values serta preservasi field lain setelah memasang patch.

Batas pool700/saved300, endpoint simpan Lab, homograf/forms, tema dan importer generik TIDAK diperbaiki. Jangan rerun importer lama karena dapat menimpa pengayaan. Tidak menulis ulang kata/SRS pengguna lama atau memulai batch berikutnya/A2/B1/B2/R3-R6/OAuth.
