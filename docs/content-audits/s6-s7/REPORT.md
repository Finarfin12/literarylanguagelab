# Penerapan S6–S7 — bukti review

Status: implementasi dan uji lokal/SQL selesai; **belum diterapkan ke produksi**. T6 Preview nyata belum selesai. T7 menunggu merge/penerapan oleh koordinator. Jangan merge sebelum bukti yang belum selesai ditinjau.

Dasar: main `e2b86dc`; branch `konten/audit-sumber-s6-s7`; versi `0.5.5` dicadangkan Sonnettia. Worktree terpisah `Shared/lll-s6-s7`; worktree Sonnettia dan PR lain tidak diubah. Pengguna menyetujui “Terapkan keduanya”.

## Tujuh temuan → perubahan

| Temuan | Sebelum → sesudah | Berkas/bagian | Dasar audit |
|---|---|---|---|
| B1 pasangan minimal | “hampir minimal” → minimal berdasarkan transkripsi materi; bukti jamak shoes tetap perlu verifikasi | `content/modules/bunyi-bahasa/02-konsonan-inggris.md`, Contoh dan pembahasan | Bunyi 02 temuan 1; Cambridge choose/shoe + definisi British Council |
| B2 konsonan akhir | getaran wajib sampai akhir → pelemahan suara dapat terjadi; beberapa petunjuk termasuk durasi vokal, dibatasi American English | berkas sama, Konsonan akhir; latihan 4; `_kuis.md` soal 5 | Bunyi 02 temuan 2, Broeders/Gussenhoven Initial and final devoicing |
| I1 judul | hanya huruf pertama/nama diri → kapital tiap kata kecuali kata tugas tidak di awal | `content/modules/bahasa-indonesia-penerjemah/03-ejaan-dan-tanda-baca.md`, Huruf kapital dan Rangkuman | EYD V Huruf Kapital 21 |
| I2 koma | dua bentuk dianggap pilihan → koma antarelemen termasuk sebelum dan untuk ≥3 unsur | berkas sama, Koma dan Rangkuman | EYD V Tanda Koma 1 |
| I3 bilangan | batas satu–sepuluh → bilangan satu kata; pengecualian perincian berurutan dan ukuran | berkas sama, Angka dan bilangan dan Rangkuman | EYD V Angka dan Bilangan 2–3 |
| I4 miring | kemunculan pertama/pilihan setelahnya → setiap kemunculan ungkapan asing, pengecualian nama diri dan tulisan tangan/mesin tik | berkas sama, Huruf miring dan Rangkuman | EYD V Huruf Miring 3 dan catatan |
| I5 jabatan | tanpa nama selalu kecil → bedakan sebutan umum dari sapaan/pengganti nama tertentu; contoh match diberi konteks umum | berkas sama, tabel/Aturan praktis, latihan 2, Rangkuman | EYD V Huruf Kapital 9–10 |

Diff latihan tepat tiga baris DB: `mod:bunyi-bahasa-2-konsonan-inggris:4`, `mod:bunyi-bahasa:kuis:5`, `mod:bahasa-indonesia-penerjemah-3-ejaan-dan-tanda-baca:2`. Tidak menambah/menghapus soal; kunci dan penjelasan konsisten. Soal/teks lain yang tidak terkait tidak diklaim sudah diaudit.

## Sumber dan tiga note QA

12 blok, 43 kemunculan: Bunyi **28**, Indonesia **15**; tanpa Wikipedia. Bunyi mempertahankan **5** status `perlu-cek` (4 pelajaran + _subject); Indonesia 0. Judul/URL/status persis lembar final, diperiksa melalui output parser resmi. Parser tidak diubah dan hanya membawa title/url/status; note tidak ditambah sepihak ke DB.

Salinan lembar audit dan QA berada di folder ini. Pada salinan audit Indonesia: note -kan menjadi **hlm. 30–31**; Widiastuti **hlm. 10 dan 75**; Pedoman Penyuntingan mencakup cerita anak termasuk naskah terjemahan **hlm. 4 dan 8**, tetapi tidak membuktikan urutan empat tahap. Sumber luar halaman yang dibaca, klaim lintas bahasa, latihan tak terkait dan contoh terjemahan lain belum diverifikasi. `ok` tidak mengesahkan seluruh isi. Cambridge shoe tidak diklaim memuat transkripsi shoes.

## SQL dan baseline nyata

Proyek **ntrhewuzyjnzjoareere**, Supabase_4; schema dibaca sebelum uji. Sepuluh pelajaran published/origin claude, edited_at NULL. reviewed_at sudah terisi dari penerbitan November dan dipertahankan; ini tidak disebut sebagai edit admin. Semua nilai parsed main cocok dengan produksi untuk 15 target, masing-masing count=1.

- `supabase/content-patches/2026-12-06-s6-s7.sql`: penerapan setelah merge oleh koordinator.
- `…-revert.sql`: mengembalikan nilai sebelumnya, hanya bila isi masih sama dengan hasil patch; metadata/timestamp tidak diubah sehingga tidak perlu ditebak saat rollback.
- `…-baseline.sql`: SELECT main/baseline; `…-expected.sql`: SELECT nilai branch setelah penerapan.
- Generator: `node scripts/generate-s6-s7-patch.mjs e2b86dc`, memakai `load-modules.mjs`/`parse-lesson.mjs`, sama dengan importer. Tidak ada salinan materi tangan dalam generator.

**15 UPDATE: 2 study_subjects + 10 study_lessons + 3 exercises.** WHERE memakai slug/subject_slug eksplisit atau subject_slug + lesson_slug (NULL untuk kuis) + tag eksplisit. Semua field parsed baseline dibandingkan, bukan hanya kolom yang berubah. Status published dan edited_at NULL/origin claude menjaga pelajaran. Setiap UPDATE memakai ROW_COUNT dan RAISE EXCEPTION bila bukan tepat satu. Hanya kolom yang berubah ditulis; metadata editorial, progres dan autentikasi tidak ditulis.

Uji T4: guard sengaja diberi baseline salah → exception expected 1 row, got 0. Uji lengkap menjalankan seluruh 15 UPDATE lalu memeriksa 15 hasil terhadap parser, masing-masing 1/true; terakhir **RAISE EXCEPTION disengaja** menggagalkan transaksi. SELECT baru sesudahnya menghasilkan 15 × count=1/matches_expected=true terhadap baseline lama. Tidak memakai pesan rollback sebagai satu-satunya bukti. Bukti mentah: [rollback-evidence.json](rollback-evidence.json). Hash body sebelum/hasil lengkap: [parser-diff.json](parser-diff.json).

## Uji per skenario

| Rencana | Hasil/bukti | Batas |
|---|---|---|
| T1/S1 | `node scripts/check-s6-s7-audit.mjs` lulus: 12 blok persis, 28+15, 5 status tetap; importer dry-run 30 mapel/150 pelajaran/981 soal | Tidak mengklaim membaca ulang seluruh referensi |
| T2/S2–S4 | Tujuh temuan di atas diperiksa di body hasil parser; klaim lama tidak ada | Verifikasi shoes tetap terbuka |
| T3/S5 | Pencarian seluruh dua modul termasuk rangkuman/latihan/kuis; 3 latihan berubah; study dan lesson-markup lulus; seluruh 62/62 berkas tes lulus | Soal tak terkait hanya regresi, bukan audit substansi |
| T4/S6 | guard mismatch ditolak, 15×1 di transaksi, hasil cocok parser; SELECT baru semua baseline cocok | Produksi tidak di-COMMIT |
| T5/S7 | tsc exit 0; build exit 0; eslint kode berubah exit 0 setelah warning generator diperbaiki; README EN/ID, FAQ, changelog, package+lock 0.5.5 | Lint repo punya temuan lama; ringkasan terpisah |
| T6 berkas nyata | 16 screenshot lokal, isi dari parser resmi, komponen/rute aplikasi sebenarnya, viewport DOM innerWidth 375 dan 1280, terang/gelap; body/sumber terbaca, sumber masing-masing 5, lencana Bunyi tetap ada, overflow body/kartu sumber false; href sama output parser | Supabase lokal palsu, sesi example.test palsu; bukan DB/Preview nyata. Ada peringatan hydration dan realtime mock tak tersedia pada dev; tidak disamarkan sebagai lulus E2E produksi |
| T6 DB/Preview nyata | Pemeriksaan build/akses PR menyusul di catatan Preview | Belum ada screenshot konten baru dari Preview DB nyata |
| T7 | Belum dijalankan; menunggu koordinator merge dan menerapkan patch | Tidak meminta koordinator mengulang tes lokal; hanya langkah pascapenerapan sesuai otorisasinya |

Log: [unit-tests.txt](unit-tests.txt), [typecheck.txt](typecheck.txt), [build.txt](build.txt), [acceptance.txt](acceptance.txt), [lint-summary.json](lint-summary.json). Salinan screenshot berlabel `screenshots/{bunyi|indonesia}-{375|1280}-{light|dark}-{body|sources}.png`. Viewport browser melaporkan area tangkapan lebih kecil karena scrollbar, sehingga lebar DOM juga dibaca langsung; angka 375/1280 merujuk innerWidth.

## Data uji dan pembersihan

Tidak membuat akun atau data uji di produksi. Tidak menghapus data pengguna. Sesi lokal palsu tidak pernah dikirim ke host produksi; server fixture mengabaikan semua tulisan dan hanya hidup di 127.0.0.1. Tidak menjalankan AI. Temp table audit transaksi dihapus oleh abort. Bukti hitungan data uji produksi dan penghentian server dicatat setelah pemeriksaan akhir. File bantu pribadi berada di workspace Flashy/work; tidak disertakan sebagai komponen aplikasi.
