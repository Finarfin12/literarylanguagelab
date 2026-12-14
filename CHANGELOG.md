# Changelog

## [0.5.36] - 2026-12-14 - Reader Kala and compact analysis

- Unified the reader question entry into one in-place Kala panel with shared history, Indonesian reading prompts and bounded authorized passage context.
- Preserved the current chat across panel close/minimize, keyboard shortcuts and full Kala page behavior; removed the unused companion endpoint and feature catalog entry.
- Added deterministic surface-to-offset expansion with unchanged strict morphosyntax validation and GPT-OSS-only low reasoning effort.
- Distinguished incomplete/oversized analysis, provider rate limits and transient failures; non-retryable failures suggest a shorter selection.
- Kept legacy parsing, the 4,096-token ceiling, model routing, database schema and existing lesson history unchanged.


## [0.5.35] - 2026-12-14 - All lesson practice activated

- Published 147 additive lesson revisions and 441 private keys in 15 bounded batches, enabling practice across all 150 published lessons.
- Preserved all 150 reading bodies, three pilot r2 revisions, retired history, existing learning records and feature flag. No schema or provider change.
- Exact full-field readback passed for every new revision/key. Eight local PostgreSQL guard/recovery groups passed; production authenticated UI smoke remains untested.
- Updated English/Indonesian documentation and help to distinguish activation evidence from untested signed-in flows.

## [0.5.34] - 2026-12-14 - Morphosyntax and staged lesson expansion

- Shared, explicit word-form and constituency detail panels for book lookup, sentence analysis, Sentence Architect and Grammar Clinic.
- Strict versioned spans/tree validation, bounded alternatives, per-actor memory cache, cancellation and one provider attempt with a 4096-token ceiling and 20-second deadline.
- Eighteen internally reviewed English/Indonesian examples, exact module-anchor links and existing private graded practice preserved.
- No new production schema, seed or provider. Interactive production practice remains on the three seeded pilots; 147 unseeded lessons fall back to complete reading.

### Lesson registry and safe fallback

- Registry 150 pelajaran published dalam 30 modul; 147 konfigurasi baru menyediakan dua aktivitas sela dan satu praktik akhir yang sesuai topik. Tiga pilot r2 dipertahankan.
- Validasi hash bacaan dan konfigurasi, penilaian server, Mulai latihan eksplisit, flag, serta fallback Baca lengkap berlaku untuk seluruh registry.
- Seed lokal dibatasi batch eksplisit, typed text/JSONB, pemeriksaan seluruh field dan table lock. Riwayat tidak dihapus; rollback memerlukan exact ID dan usage nol.
- Materi, sumber, tugas, kuis, progres dan CEFR lama dipertahankan. Aplikasi dirilis sebagai 0.5.34; seed E2 untuk 147 pelajaran tetap menunggu review terpisah.

## [0.5.33] - Pilot Modul Belajar interaktif

- Koreksi seed additive r2: riwayat r1 dipertahankan sebagai retired; sembilan display menggunakan text, dengan table lock dan readback canonical penuh.
- Tiga pilot dan sembilan aktivitas memakai penilaian server serta penyimpanan atomik terisolasi dari latihan/progres lama.
- Mulai latihan lewat POST eksplisit; render, GET, HEAD, RSC dan prefetch hanya membaca kesiapan. Baca lengkap tetap tersedia; flag server memagari seluruh endpoint.
- Migrasi additive 0040/0041 menyediakan tabel private, RLS owner-read dan lima RPC service-only dengan ACL eksplisit; seed dibatasi tiga revisi reviewed.
- Next.js/eslint-config-next 16.5.1, penghapusan wrapper PWA nonaktif, serta koreksi lint lifecycle/typing. Logo dan service worker manual dipertahankan.
- README EN/ID, pusat bantuan dan panduan Liter AI diperbarui. Hasil integrasi database, PR/Preview dan produksi dicatat terpisah; dokumen ini bukan bukti sudah live.

## [0.5.32] - Keamanan P1 (kandidat lokal, belum produksi)

- SEC01: cabut UPDATE teks publik/anon, batasi ke owner/admin dengan pelindung OR, cegah transfer owner, pertahankan SELECT publik, DELETE lama dan FK SET NULL.
- SEC02: unggahan Avatar memakai namespace userId/objectId; policy INSERT/UPDATE/DELETE memerlukan owner metadata dan path yang cocok. Objek legacy tanpa bukti ownership tetap immutable, tanpa pemindahan atau penghapusan data nyata.
- AUTH01: trigger signup tanpa xp/streak, search_path eksplisit, role user tetap, nama dibatasi, collision/race username ditangani tanpa menimpa profil.
- Migrasi guarded, rollback penahanan yang tidak membuka celah lama, fixture PostgreSQL native dan dokumentasi batas uji layanan. Tanpa OTP/P2/B1, DB produksi, push atau deploy.

## [0.5.31] - Listening F1/F2 (kandidat PR)

- Skor dikte memakai jarak edit token berurutan dan dibatasi 0–100; audio tanpa transkrip tidak dinilai atau dikirim sebagai evidence. Kuis kosong tidak membagi nol.
- Dua engine audio mendapat putar/jeda/lanjut/ulang/kecepatan yang konsisten, penjelasan restart suara browser, galat dan cleanup navigasi/sumber.
- Kontrol posisi dan volume bawaan audio berkas dipertahankan; putar/jeda bawaan tersinkron dengan status pemutar.
- Fixture lokal, regresi skor/lifecycle dan screenshot responsif; tanpa perubahan progres historis, DB, provider atau temuan F3–F8. PR terpisah setelah pemeriksaan lokal/QA; merge produksi menunggu review koordinator.

## [0.5.27] - Ikon buku terbuka dan pena

- SVG konsep A hijau?emas diterapkan ke merek, favicon, metadata, manifest/PWA; turunan PNG/ICO dan safe-area maskable.
- Pemilik URL icon.png tunggal; pembaruan cache merek mempertahankan cache offline/buku/progres. Worker manual tetap pemilik tunggal, generator webpack dinonaktifkan.

## [0.5.25] - Sumber modul, gelombang 4

- 231 referensi Wikipedia di sebelas modul terakhir diganti sumber hasil audit (total 577 di 27 modul); isi dan kuis tetap. Basis data belum disinkronkan.

## [0.5.24] - Sumber modul, gelombang 3

- 173 referensi Wikipedia di delapan modul sastra dan menulis diganti sumber hasil audit; isi dan kuis tetap. Basis data belum disinkronkan.

## [0.5.23] - Sumber modul, gelombang 2

- 116 referensi Wikipedia di lima modul penerjemahan dan riset diganti sumber hasil audit; isi dan kuis tetap. Basis data belum disinkronkan.

## [0.5.22] - Pelengkap di Bedah Sintaks

- Peran baru Pelengkap (sian) terpisah dari Objek; prompt menyatukan frasa verba majemuk; versi cache syntax-v4.

## [0.5.21] - Sumber modul, gelombang 1

- Koreksi keselamatan dosis: tanpa nol di belakang (5 mg, bukan 5.0 mg), nol di depan wajib (0,5 mg).
- Redaksi Membaca Cepat & Ide Pokok (batas waktu, suara batin, regresi, atribusi ringkasan) dan kapitalisasi gelar di teks sejarah.
- 57 referensi Wikipedia di tiga modul diganti sumber hasil audit. Basis data belum disinkronkan.

## [0.5.20] - Cakupan warna Bedah Sintaks

- Peran baru Penjelas (hijau) dan Penghubung (ungu); prompt mencakup anak kalimat; versi cache syntax-v3.
- Legenda lima warna di kotak status (rata kiri, ringkas); bilah legenda lama dihapus.

## [0.5.19] - Keandalan Bedah Sintaks

- Status terpisah dari teks asli: loading, lengkap teknis, parsial, gagal dan limited; retry manual hanya bagian gagal/terbatas.
- Segmentasi exact per kalimat ber-offset tanpa batas45kata; input6000/output12000, object JSON text/role tervalidasi dan klasifikasi error aman.
- Abort/generation/source cache, deadline client20detik, concurrency3; StrictMode tidak menggandakan request.
- Metadata finish reason kompatibel; fitur sintaks memakai singleAttempt dan redaksi usage, tanpa mengganti model atau retry fitur lain.
- Golden sintetis direview dan diuji tanpa AI berbayar; keberhasilan provider produksi belum diverifikasi.

## [0.5.18] - Navigasi Word Lookup

- Word Lookup A–Z di bawah Terjemahkan pada Alat dan tersedia di sidebar ringkas.
- Penanda aktif kamus memakai tautannya sendiri; HP tetap lima tujuan dengan Menu aktif.
- Isi kamus, pencarian, data dan pintasan lintas hub tetap.

## [0.5.17] - Kosakata A1 batch06

- 25 entri rank126-150 ID/POS/contoh orisinal,dua review25/25 hash sama. EN hanya number/high/talk;EN22lain/priorbatches/rank/level/forms/theme tetap.
- Guarded forward/reverse exact25/CAS/locks/count/reviewhash termasuk3EN,reverse menolak editadmin. Tanpa runtime/UI/Lab/importer/vocabulary/SRS berubah.
- 150/500 A1 hanya sesudah publikasi koordinator,bukan validasi CEFR empiris;putted tetap backlog tanpa diajarkan sebagai pastput.

## [0.5.16] - Kosakata A1 batch05

- Menyiapkan25 entri rank101-125 ID/POS/contoh orisinal, dua review25/25 hash sama. EN hanya child/last/too/problem; EN21 lain dan batch01?04 tetap.
- Guarded forward/reverse CAS/locks/exact25/reviewhash, termasuk empat EN dan rollback yang menolak edit admin. Tanpa perubahan runtime/UI/Lab/importer/vocabulary/SRS.
-125/500 A1 hanya setelah publikasi koordinator, bukan validasi CEFR empiris.

## [0.5.15] - Kosakata A1 batch04

- Menyiapkan25 entri rank76-100 ID/contoh/POS orisinal; dua review25/25 pada hash sama. EN hanya right/even/most/back diselaraskan dengan persetujuan editorial, EN21 lain dan batch01?03 tetap.
- SQL forward/reverse exact25/CAS/locks/count/review/hash termasuk empat EN; menolak drift/replay dan reverse setelah edit admin. Tidak mengubah vocabulary/SRS atau perilaku UI/Lab/importer.
- Cakupan100/500 A1 hanya setelah publikasi oleh koordinator, bukan validasi CEFR empiris.

## [0.5.14] - Kosakata A1 batch03

- Menyiapkan25 kata rank51-75: ID/contoh/POS orisinal, dua review25/25 hash sama. EN hanya up/some/could diselaraskan sesuai keputusan user; EN22 lain dan batch01?02 tetap.
- Forward/reverse SQL exact25, locks, CAS termasuk tiga EN, review/hash dan count; menolak drift/replay/rollback setelah edit admin. Tidak menyentuh vocabulary/SRS.
- Cakupan75/500 A1 hanya setelah publikasi patch oleh koordinator; UI/Tambah10/Lab/importer tetap. Bukan validasi CEFR.

## [0.5.13] - Kosakata A1 batch02

- Menyiapkan25 target rank26-50, arti ID/contoh/POS dengan satu sense; definition_en/rank/level/forms/theme/batch01 tidak diubah.
- Dua review editorial terikat hash, patch/reverse CAS25 target satu transaksi serta SELECT before/after; publikasi oleh koordinator, bukan deploy otomatis.
- Setelah publikasi cakupan ditinjau50/500 A1, bukan seluruh A1. Perilaku UI/Tambah10/Lab/importer/tema tidak berubah; vocabulary dan SRS pengguna tidak disentuh.
- README EN/ID, FAQ/APP_DOCS dan versi/lock diselaraskan. Catatan definisi EN existing ditunda untuk keputusan terpisah.


## [0.5.12] - Kosakata A1 batch01

- Menyiapkan25 entri rank1-25: satu sense/POS/arti ID/contoh orisinal, dengan review Terriya dan Astraiya 25/25; koreksi EN he tercatat.
- Per level memakai ID dan EN pendukung; Tambah10 menyalin ID/contoh, fail closed pada ownership error, conflict-do-nothing dan added aktual menjaga kata/SRS pengguna.
- Artefak sumber/review serta patch dan reverse SQL guarded25 target dalam transaksi; koordinator memasang, bukan otomatis saat deploy. Rank/level/forms/theme tetap.
- README EN/ID, FAQ, APP_DOCS, versi/lock diselaraskan. Tidak memperbaiki pool Lab/homograf/importer generik atau memvalidasi CEFR.


## [0.5.11] - Mitigasi saran Placement

- Submit/replay menyimpan hasil saran tanpa mutasi profil, skill, evidence atau riwayat; hasil lama tidak diterapkan ulang.
- Hasil berjudul Saran titik awal belajar dengan catatan perkiraan, level profil dan pemilihan manual kosong.
- Gunakan level pilihan menyimpan sumber manual secara atomik; kegagalan tidak tampil sukses.
- Migrasi aditif 0038 memperkenalkan RPC saran/manual berversi; semantik RPC lama dipertahankan. Pasang sebelum merge, bukan melalui PR ini.
- Algoritme, bobot, soal, Tes Naik Level dan profil lama tidak diubah. README EN/ID, FAQ dan APP_DOCS diselaraskan.

## [0.5.10] - R1a keamanan Placement Test

- Kunci, penilaian dan alur adaptif lama pindah ke sesi server berversi; endpoint generate/finalize/skor klien lama ditolak.
- Ownership, expiry satu jam, resume, batas sesi baru, validasi generator/opsi/index, CAS jawaban dan finalisasi atomik idempoten.
- Pemeriksaan resume awal menahan tindakan sampai selesai agar respons lama tidak menimpa pilihan manual baru.
- Hasil berlabel estimasi; tidak mengklaim validitas CEFR. Pilih level manual tetap tersedia; Tes Naik Level tidak berubah.
- Migrasi aditif 0037 harus dipasang sebelum merge/deploy. Hasil resmi di sesi baru; tabel hasil lama tidak dipercaya atau dibaca alur ini. README EN/ID, FAQ dan APP_DOCS diperbarui.

## [0.5.9] - Catatan pendamping Modul Belajar

- Memendekkan catatan bantuan dan hasil sederhana; pengingat pemeriksaan tetap terlihat dan nama pengirim menjadi Pendamping.
- Hanya tiga literal UI bersama yang berubah; materi, sumber, layout, API dan database tetap. README EN/ID serta APP_DOCS diselaraskan.

## [0.5.8] - Label ikon sentuh pada pembaca terbaru

- IconButton/IconLink menyediakan hover, fokus keyboard, tekan lama 450 ms tanpa aksi, pembatalan gerakan, dan penutupan sentuh 1,5 detik. Ketuk biasa langsung bekerja.
- Label HP dan panduan tiga detik yang bisa diulang dari Bantuan; keterangan Indonesia dan aria-label tanpa title ganda.
- Diselaraskan dengan panel 11 lensa/4 kelompok, kutipan buku asli, tab Bunyi, pembatalan respons lama, dan Teks sesuai level dari 0.5.7; tidak mengembalikan lensa lama.
- README EN/ID, APP_DOCS, FAQ dan laporan uji diperbarui. Tidak ada migrasi atau perubahan database.

## [0.5.7] - Perbaikan lensa kata

### Diperbaiki
- Peta makna dan Kolokasi tidak lagi membuat panel arti rusak bila jawaban bukan JSON: satu parser aman, pesan "Hasil tidak bisa ditampilkan. Coba lagi." dan tombol **Coba lagi**. Pesan galat dibedakan: batas pemakaian (429), AI tidak tersedia (503), dan galat lain.
- Respons lama tidak lagi menimpa kata baru, hasil dari kalimat konteks lama tidak dipakai ulang, dan pesan galat tidak pernah tersimpan lewat **Simpan Kata** (yang kini menyimpan definisi ringkas 1–2 kalimat dari Fokus sastra, bukan seluruh Markdown).
- Analisis kalimat juga membuang respons basi saat kalimat atau lensa berganti, dan membedakan pesan galat.

### Diubah
- 16 lensa menjadi **11 lensa dalam 4 kelompok** berlabel Indonesia: Makna (Fokus sastra, Terjemahan, Nuansa & sinonim), Bunyi (Pelafalan, Rima), Asal & budaya (Asal kata, Budaya, Kutipan di buku ini), Struktur (Grammar, Kolokasi, Peta makna). Id lama tetap diterima API lewat alias. Lyricism dan Metaphors pindah ke ✨ Analisis kalimat (tab **Bunyi** baru dan Idiom & Kiasan).
- **Kutipan di buku ini** menggantikan Quote: kalimat nyata dari buku yang sedang dibuka (batas kata, bentuk turunan sederhana, frasa utuh; jumlah kemunculan, maksimal 5 kutipan tersebar dengan Bab dan Hal, tombol Muat lagi, ketuk untuk lompat dan menyorot kalimat). Tanpa AI dan tanpa kutipan karangan; tombol opsional **Bandingkan pemakaiannya** hanya membahas kutipan yang dikirim.
- Satu aturan bahasa jawaban (lib/lens-language.ts): level pengguna menentukan bahasa, kecuali pilihan eksplisit **Selalu Indonesia/English** di Pengaturan (baru: **Ikuti level saya**, bawaan); Terjemahan selalu Indonesia. Prompt lensa tidak lagi menyebut bahasa sendiri. Pengguna yang pernah menyimpan pilihan Indonesia tetap memakainya sampai mengubahnya.
- Pelafalan (IPA), Rima, Kolokasi, Peta makna, dan kandidat sinonim kini berasal dari data Datamuse lewat `/api/lexicon` (timeout 4 detik, cache 1 hari); bila gagal, lensa memakai AI berlabel "perkiraan AI". Peta makna berwarna per jenis hubungan dengan legenda. Lensa yang kurang cocok (Rima/Pelafalan untuk frasa lebih dari 3 kata; Budaya/Asal kata untuk kata tugas) diredupkan dengan keterangan; kata tugas membuka Grammar. Setiap jawaban berlabel "berbantuan AI" atau sumbernya.
- Cache jawaban AI lensa di server per (kata, hash kalimat konteks, lensa, bahasa, versi prompt): migrasi `0036_lens_answers.sql` (RLS hanya service role, rollback di komentar; 0034 dicadangkan OAuth, 0035 dipakai PR Teks sesuai level). Kode tetap jalan tanpa tabel. Migrasi 0035 dan 0036 diterapkan ke produksi pada 7 Desember 2026.
- Catatan: Datamuse akan mewajibkan API key mulai 1 Februari 2027; sampai saat itu layanan dipakai tanpa key dan bila ditolak lensa jatuh ke AI.

## [0.5.6] - Teks sesuai level

- Mengganti Beginner Mode menjadi Teks sesuai level dengan A1–C1, level awal satu di bawah profil (minimal A1, tanpa profil A2), dan pilihan per buku di perangkat.
- Menyatukan aturan editorial, pemeriksaan seluruh NGSL, satu retry dengan hasil terbaik, lencana jujur, dan cache service role per hash/level/versi sebelum kuota AI. C1 tanpa angka cakupan.
- Simplify pada Analisis mengikuti pilihan pembaca; respons lama dibatalkan saat level berubah. Validasi level dan batas teks 2.000 karakter.
- Migrasi 0035 disiapkan dengan RLS/rollback dan fallback sebelum pemasangan; dokumentasi EN/ID, FAQ/panduan, APP_DOCS dan versi package diselaraskan.

## [0.5.5] - Audit sumber S6–S7

### Diubah
- Mengganti 12 blok sumber Bunyi Bahasa dan Bahasa Indonesia untuk Penerjemah: 28 + 15 kemunculan, tanpa Wikipedia; status perlu-cek tetap.
- Memperbaiki pasangan minimal berdasarkan transkripsi materi, pelemahan suara akhir dalam American English, serta kapital judul/jabatan, koma perincian, bilangan satu kata, dan huruf miring menurut EYD V. Tiga latihan terkait diperbarui, termasuk satu soal kuis.
- README EN/ID, FAQ sumber, dan laporan penerapan mencatat batas bukti shoes dan audit sebagian; tiga catatan QA Indonesia diperjelas.
- SQL produksi dan pembaliknya dihasilkan parser resmi: 15 UPDATE terjaga baseline, setiap UPDATE wajib tepat satu baris. Disiapkan untuk tinjauan; belum diterapkan ke produksi.

## [0.5.4] - Tanya Kala terlihat di Beranda dan Kata

### Ditambahkan
- Bank 48 contoh Tanya Kala dalam enam kategori dan rentang CEFR; empat kategori berbeda per kunjungan, maksimal dua contoh pribadi dari data akun sendiri, ID set terakhir per akun, tombol Contoh lain tanpa panggilan AI, dan enam sapaan termasuk waktu perangkat. Beranda/Kata memakai bank yang sama. Tidak ada timer pergantian.
- Kartu Tanya Kala sesudah fokus Beranda, dengan pintu tulis dan dua contoh pertanyaan; kartu konteks kata sesudah Review di hub Kata, dengan form GET yang bekerja tanpa JavaScript.
- Draf pertanyaan dari ?tanya= pada /lingowise dan alias /tanya-kala: teks biasa maksimal 300 karakter tanpa karakter kontrol, tidak terkirim otomatis. Fokus kolom hanya melalui ?fokus=1; kata dibatasi 60 karakter dan di-encode.

### Diubah
- Tanya Kala menjadi item pertama Menu; bilah bawah tetap lima tombol dan sidebar desktop tetap menampilkan Kala.
- README EN/ID, FAQ dan Tips Cepat Pusat Bantuan, serta referensi Liter AI diperbarui. Tidak ada migrasi, environment variable baru, atau perubahan API chat.



## [0.5.3] - Audit sumber & koreksi modul Struktur Kalimat Dasar

### Diubah
- Memperbarui blok `sources` pada 6 berkas modul `content/modules/struktur-kalimat-dasar` (01–05 dan `_subject.md`) dengan sumber pendidikan tingkat B (Purdue OWL, British Council LearnEnglish, Cambridge Dictionary); dua entri lintas bahasa di pelajaran 01 dan 02 ditandai `perlu-cek`.
- Menerapkan 6 temuan koreksi ke isi pelajaran 03–05 (terminologi tense, future & penanda waktu, pertanyaan subjek dengan *do/does* penegasan, superlative informal untuk dua hal, pengecualian *the* pada superlative, dan adjective dua suku kata dengan *-er/-est*) beserta penyesuaian instruksi/penjelasan latihan di pelajaran 03.
- Menambahkan FAQ singkat "Dari mana sumber modul?" di Pusat Bantuan (`/help`).
- Menyiapkan patch SQL produksi di `supabase/content-patches/2026-12-06-struktur-sumber.sql` (belum dijalankan ke produksi). Berkas dihasilkan dari berkas modul memakai parser `scripts/lib/load-modules.mjs` (sama dengan `import-modules.mjs`), hanya mengubah kolom yang berbeda dari `main` (6 baris modul + 1 baris latihan), dibungkus `BEGIN/COMMIT` dengan pengaman 1 baris per `UPDATE`; `.gitignore` diberi pengecualian `supabase/content-patches/**`. Isi produksi 5 pelajaran terbukti sama dengan `main` (md5 `body_md`).

## [0.5.2] - v6 Ruang tampil di sidebar desktop, menunggu review

### Diubah
- Sidebar desktop menampilkan Ruang I, II, III dan Koleksi saya langsung (tidak lagi tersembunyi di bawah "Lainnya"), tiap ruang bisa dibuka/ditutup dengan jumlah alatnya; pilihan diingat per perangkat (localStorage `lll.sidebar.rooms`) dan ruang yang memuat halaman aktif selalu terbuka. Isi ruang per seksi sama dengan /menu di HP.
- "Lainnya" hanya berisi isi Komunitas, sama dengan /menu. Kotak alat tetap; tidak ada alat dihapus.
- Sidebar yang diciutkan menjadi rel ikon: tiap ruang berupa ikon ber-tooltip yang membuka /ruang/<slug>.
- Hitungan ruang diambil dari helper bersama lib/room-nav.ts yang juga dipakai /menu.
- Dokumentasi #10 dipertahankan; README EN/ID, FAQ, kartu panduan dan Tips Cepat Pusat Bantuan, serta referensi Liter AI diselaraskan dengan Ruang desktop.

## Documentation update — 2026-12-06

- README EN/ID disusun ulang untuk seluruh perubahan 5 Desember: navigasi dan Ruang, Peta, CEFR, pelajaran, Baca dan Pinjam, ketuk kata, Vocab Lab, idiom, Kala, profil, serta admin AI/MCP.
- Pusat Bantuan dan referensi Liter AI diperbarui; petunjuk flashcard lama, sumber buku, dan Tanya Kala diselaraskan.
- Status Ruang desktop dan label ikon dibedakan dari fitur yang sudah tergabung; tidak mengklaim migrasi atau pengujian perangkat nyata.
- Hanya dokumentasi dan teks bantuan; versi aplikasi tetap 0.5.1.

## [0.5.1] - v6 perbaikan P0 ketuk kata di HP, menunggu review

### Diperbaiki
- Ketuk satu kata di teks bacaan sekarang membuka arti kata di HP dan desktop. Sebelumnya arti hanya muncul bila ada seleksi teks saat mouseup/touchend, sehingga ketukan di HP tidak melakukan apa-apa.
- Seleksi frasa (2-5 kata) memakai selectionchange dengan debounce 400 ms, tidak lagi bergantung pada touchend (di Chrome Android tekan lama berakhir dengan touchcancel dan menggeser pegangan seleksi tidak memicu event sentuh).
- Ketukan dibedakan dari gulir dan tekan lama (gerak > 10 px atau > 500 ms bukan ketukan); tautan, tombol, dan tooltip idiom/budaya tidak memicu arti kata; Tongkat Ajaib aktif tetap untuk analisis kalimat.
- Kata yang dicari disorot sementara (CSS Highlight API) dan tanda baca di tepi dibuang. Tidak ada pembungkus span per kata.
- Panel arti kata di HP: bisa dibesarkan ke layar penuh dan ditutup dengan geser ke bawah, "Simpan Kata" memakai area aman, isi lensa bisa digulir, judul frasa tidak terpotong. Ketukan yang membuka panel tidak lagi menutupnya lewat klik hantu pada latar.
- Klik tunggal dengan mouse menunggu 250 ms agar klik ganda tidak membuka panel dan menggeser teks lebih dulu.

### Ditambahkan
- Petunjuk sekali per perangkat: "Ketuk kata untuk melihat artinya".

## [0.5.0] - v6 PR admin-mcp, menunggu review

### Ditambahkan
- Admin MCP: POST /api/mcp (Streamable HTTP), token pribadi ber-hash (kedaluwarsa, cabut, terakhir dipakai), 29 alat konten/AI/pengguna, audit admin_mcp_audit, batas laju, cek Origin, halaman /admin/mcp dengan contoh konfigurasi.
- Penyedia AI: preset (diverifikasi dari dokumentasi resmi), uji dan ambil model otomatis, kemampuan/harga otomatis, Sinkronkan model, routing massal, uji fitur, cadangan naik jadi utama bila utama nonaktif.
- OpenRouter OAuth PKCE. Migrasi 0033_admin_mcp.sql (hanya ditulis).

### Diubah
- GROQ_VISION_MODEL dihapus: OCR memakai rutenya atau model vision aktif pertama.
- ProviderError tanpa parameter property (agar tes jalan di Node strip-only); /api/mcp dikecualikan dari sesi di proxy.ts.

## [0.4.0] - v6 PR A4, menunggu review

### Ditambahkan
- Ngobrol dengan Kala: tutor mengikuti CEFR, empat pembuka, konteks pelajaran/bacaan/kata, Markdown aman, salin jawaban, berhenti menunggu, riwayat per akun dengan RLS dan cadangan sesi sebelum migrasi.
- Kala berpose sesuai status, kedip/napas/titik berpikir, reduced-motion, pengaturan animasi dan jeda saat tab tersembunyi.
- Migrasi 0032 (hanya ditulis dan diuji lokal), fitur AI kala-chat menyalin routing liter-ai tanpa id model hardcode. Alias /tanya-kala.
- Idiom kurasi berdampingan dengan Idiom milikku, filter/cari, arti Indonesia/Inggris, sumber, level perkiraan dan Simpan ke Kata. Migrasi 0031 dari koordinator.

### Diperbaiki
- Sampul asli di rak, hasil Gutendex dan kepala pembaca; gagal memuat kembali ke BookSpine. Placeholder judul/penulis tidak disimpan; rak lama dipulihkan dari header Gutenberg.
- Tab Alat analisis tetap memuat delapan alat, tanpa Beta, Sparkles, atau Laboratory Result.

## [0.3.2] - v6 PR A3, menunggu review

### Ditambahkan
- Pinjam buku modern di Baca > Internet Archive: segmen Baca di sini | Pinjam. Daftar dari OpenLibrary (`ebook_access:borrowable`) lewat `/api/ia/lending` (rate limit, timeout 8 detik, cache 5 menit); tombol "Pinjam di Internet Archive" membuka archive.org di tab baru. Buku pinjaman tidak pernah dibuka di pembaca (route teks tetap 403).
- Profil: kepala bergaya gabungan, satu kartu Rapor level (level, lima keterampilan dengan kemajuan dan satu langkah berikutnya, Tes Naik Level), Ringkasan belajar, Aktivitas terakhir berbahasa Indonesia, baris Komunitas. `lib/evidence-labels.ts` memetakan sumber bukti ke label Indonesia.

### Diubah
- Tes Naik Level selalu bisa diambil: tanda kesiapan hanya informasi, penghalangnya hanya masa jeda dengan tanggal jujur (`levelTestAccess`, `/api/level-test`, `/english-lab/level-test`). Saran di Beranda tetap hanya muncul saat tanda kesiapan lengkap.
- Kata hari ini: satu sumber untuk kartu dan panel (`/api/wotd?ringkas=1`), kata baru dari Kosakata Inti sesuai level yang belum tersimpan, arti singkat Indonesia; panel mengajarkan kata yang sama (`?word=`). Cadangan konsisten bila API gagal.

### Diperbaiki
- Pembaca buku dari Rak bacaan menampilkan judul dan penulis: href rak membawa `title` dan `author`, cadangan dari header teks Project Gutenberg bila Gutendex tidak menjawab, cache berisi placeholder dipulihkan.

### Dihapus dari profil
- Lencana/pencapaian, kartu Idiom, dan pengikut di kepala (pengikut pindah ke baris Komunitas bila ada).

## [0.3.0] - v6 PR A2, menunggu review

### Ditambahkan
- Token kertas, pita bergelombang, kartu fokus, rak buku interaktif, dan jalur belajar bersama untuk Beranda serta Peta; tema terang/gelap dan gerak terbatas.
- Kaitan CEFR capaian, prasyarat, dan tidak berlaku; deskriptor CV 2020 bertaut halaman PDF dan tanggal pemeriksaan pelajaran.
- Migrasi idempoten 0029, bank 94 deskriptor, mapping 150 pelajaran dan 12 unit, serta seed dry-run dengan konfirmasi host. Belum dijalankan ke produksi.

### Ditambahkan (T7, T8)
- Kata menjadi hub bertab berbasis URL: Kata, Vocab Lab, Grammar (Dasar, Intermediate, Pro dari `grammar_topics.cefr_level`), dan Teks (Library teks, Buat & Tambah Teks, OCR Lens), ditambah daftar Alat kata. Baca (`/baca`) memuat pencarian buku dan Rak bacaan.
- Vocab Lab `/kata/lab`: latihan 10 kata dengan tujuh format, pemilih format per kata, pengecoh dari `core_words`, hasil memperbarui SRS lewat `lib/srs-review.ts` (fungsi SM-2 yang sama dengan Review), tanpa AI dan tanpa migrasi. Rute `/api/vocab-lab`.
- Rute lama `/library`, `/gutenberg`, `/english-lab/grammar`, `/english-lab/flashcard` mengalihkan ke lokasi baru; menu, sidebar, dan Ctrl+K menunjuk ke lokasi baru. Kartu Idiom menampilkan keadaan kosong yang jujur bila tabel idiom kosong.

### Diubah
- Beranda memusatkan bab berjalan, dengan review kata serta rak bacaan di samping jalur; semua pintu lama tetap di Jelajahi lainnya.
- Peta rak dan panel dapat diganti ke daftar lengkap; sidebar tetap lengkap. Kata, Baca Buku, Menu, dan pelajaran memakai tipografi serta garis tinta yang sama.
- Kolom rujukan unit bernama `cefr_ref_level` agar `course_units.cefr_level` A0/A1/A2 tidak tertimpa. Kueri kembali ke versi lama bila skema CEFR belum tersedia.
- Konten server tetap terlihat sebelum hidrasi, termasuk ketika preferensi gerak server dan browser berbeda. Kala berhenti setelah satu putaran; penanda sekarang berdenyut paling banyak dua kali.

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/). Versi 0.x: perubahan minor boleh mengubah perilaku.

## [0.2.2] — v6 A8 pembaca pindaian (belum dirilis; menunggu tinjauan)

### Diperbaiki
- **O1** Teks pindaian Internet Archive tidak lagi tampil sebagai puisi: baris pindaian dalam satu paragraf digabung menjadi prosa sebelum dipecah menjadi blok (judul bab tetap sendiri). Teks bersih (.txt, Gutenberg, Gutendex) tidak melewati jalur ini, jadi puisinya tetap bait. Pemecah blok dipindah ke `lib/book-blocks.ts` tanpa perubahan perilaku.
- **O2** Spasi sebelum tanda baca dan di dalam tanda kutip hasil OCR dirapikan ("go ;" menjadi "go;").
- **O4** Header pembaca berbahasa Indonesia: "Tanya soal bacaan" dan "± 10 jam 43 menit baca" (jam bila lebih dari 60 menit).

## [0.2.1] — v6 A7 perbaikan anti-slop (belum dirilis; menunggu tinjauan)

Spek: `docs/v6/07-Anti-Slop-A7.md`; audit: `anti-slop/audit-001-2026-12-05.md` (16 temuan). Tanpa migrasi dan tanpa dependency baru.

### Diperbaiki
- **S1** Pembaca pindaian Internet Archive: huruf awal hias tidak lagi hilang ("MR. BENNET" kembali utuh bila teksnya sendiri memuat "Mr. Bennet"; satu huruf kapital sendirian bukan lagi dianggap nomor halaman).
- **S2** Sampul gagal atau kosong menampilkan `BookSpine` berjudul di ketiga tab, tanpa teks alt rusak.

### Diubah
- **S3-S5, S15** Label kapital renggang yang hanya mengulang judul dihapus; ikon ✨ (Sparkles) diganti ikon yang relevan; panah dihapus dari tombol; "Kata hari ini" dan tombol Pelajari memakai Button secondary.
- **S6** Hub Kata: Review jadi blok fokus ("Ulang N kata"), pintu lain daftar ringkas, Vocab Lab "Segera" paling bawah.
- **S7-S9** Baca Buku: header rata kiri, tab bergaris bawah, kolom cari radius kontrol, tanpa slogan dan badge sumber, teks "Cari"/"Baca"/"kamu".
- **S10** Di Peta Belajar hanya satu kotak cari ("Cari di materi"); Ctrl+K tetap bekerja.
- **S11** Satu nama "Tanya Kala" di teks UI (rute `/lingowise` dan API tetap; pencarian fitur masih menemukan "lingowise").
- **S12, S14** Beranda pemula: cuplikan modul berikutnya dari data menggantikan kartu Peta; satu gaya penanda status (`StatusMark`) di Peta dan Beranda.
- **S13** Ikon level/tahap di Peta 48 px. **S16** Pose Kala per konteks.

## [0.2.0] — v6 PR A "Fondasi alur" (belum dirilis; menunggu tinjauan)

Spek: `docs/v6/`. Satu alur belajar yang jelas untuk pemula, dengan maskot Kala. Tanpa game, streak, poin, atau fitur terkunci. Tanpa migrasi baru.

### Ditambahkan
- **A0 Ilustrasi**: 6 pose maskot Kala, ikon level A0–C1 dan tahap Modul (`public/illustrations/`), komponen `Kala` (medali krem di mode gelap, animasi mati saat *reduced motion*).
- **A1 Navigasi**: Beranda · Belajar · Baca · Kata · Menu (bilah bawah dan Sidebar dari satu sumber, `lib/primary-nav.ts`); hub `/kata`; Sidebar: Terjemahkan, Kotak alat, Tanya Kala; Komunitas dan ruang lama di Lainnya.
- **A2 Beranda pemula**: satu kartu Langkah berikutnya, maksimal dua kartu sekunder, "Jelajahi lainnya"; onboarding dengan tiga pilihan di layar pertama.
- **A3 Peta Belajar** `/belajar`: kode modul (`A1.3`, `F.2`), "Modul N dari M", persen menuju level, Selesai · Sekarang · Berikutnya, Lanjutkan, gerbang Tes Naik Level (informasi), latihan pendukung; Ctrl+K "Cari di materi" (`/api/materi/search`).
- **A4 Halaman pelajaran**: waktu baca, kotak "Kenapa ini penting?", istilah yang bisa disentuh, diagram bertahap, audio normal/pelan, Salin, Berikutnya.
- **A5 Tutorial awal** 5 langkah bersama Kala, tersimpan per akun (`profiles.preferences.tour_v6`), bisa diulang dari Pusat Bantuan.
- **A6 Internet Archive** di Buku klasik: pencarian dan pembaca lewat route server dengan penyaring hak cipta, pembersihan OCR, rate limit, timeout, dan cache.

### Diubah
- `/ruang/belajar-dasar` dialihkan ke `/belajar` (`?semua=1` membuka daftar lama). "Baru mulai dari nol" dan level yang dipilih di onboarding menuju Peta Belajar.
- Tab Buku klasik: **Gutenberg (server)** diganti **Internet Archive**; OpenLibrary dan Gutendex tidak berubah. Pilihan `server` di localStorage dipetakan ke Internet Archive. `/api/gutenberg/search` ditandai `@deprecated`.
- Pengaturan tidak lagi menghapus kunci preferensi lain saat menyimpan.
- `scripts/run-tests.mjs` memakai flag TypeScript hanya bila Node mengenalnya (Node 26); `tests/l1` dan `tests/sw` dibuat portabel (CRLF, parameter property).

### Tidak berubah
Tidak ada fitur atau route yang dihapus; tidak ada migrasi database.
