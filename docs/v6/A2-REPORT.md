# A2 laporan: desain "Buku cerita + Perpustakaan hangat" dan tampilan CEFR

Versi 0.3.0, branch `v6/a2-tampilan`. Spek: [11-Desain-Gabungan-CEFR.md](./11-Desain-Gabungan-CEFR.md), [10-Kaitan-CEFR.md](./10-Kaitan-CEFR.md).

## Pemasangan data CEFR (dilakukan operator, bukan pipeline)

1. Tinjau [`supabase/migrations/0029_cefr_mapping.sql`](../../supabase/migrations/0029_cefr_mapping.sql). Idempoten; menambah kolom `cefr_*` di `study_lessons` dan `course_units` (`cefr_ref_level` untuk unit, agar `cefr_level` A0/A1/A2 kursus tidak tertimpa) serta tabel baca-publik `cefr_descriptors`.
2. Jalankan migrasi lewat jalur migrasi biasa.
3. Dry-run seed: `node scripts/apply-cefr-mapping.mts`. Hasil di mesin pengembang: 94 deskriptor bank, 150 pelajaran (capaian 60, prasyarat 80, tidak berlaku 10), 12 unit. Kolom `body_md`, `objectives`, `summary_md`, `task`, `sources` tidak ditulis.
4. Tulis: `node scripts/apply-cefr-mapping.mts --apply --confirm-host <host-target>` dengan kredensial dari environment. Jangan commit kredensial.

Sebelum migrasi terpasang, kueri kembali ke versi lama dan blok CEFR tersembunyi (tes `cefr-schema-fallback`: 42703, 42P01, PGRST204, PGRST205).

## Kontras (WCAG, rumus luminans relatif)

| Pasangan | Rasio |
|---|---|
| Teks putih di punggung A0 `#8a6420` | 5,35 |
| A1 `#22804f` | 4,92 |
| A2 `#a24a2f` | 5,90 |
| Fondasi `#7a6a2c` | 5,35 |
| Transisi `#3f5a7d` | 7,07 |
| Pendalaman `#6a4c7d` | 7,14 |
| Lanjut `#4f6e4b` | 5,73 |
| Teks gelap di penanda "sekarang" `#f2c14e` | 10,15 |
| Lencana CEFR terang (`brand-ink` di `brand-tint`) | 5,47 |
| Lencana CEFR gelap (`brand-ink` di `brand-tint`) | 6,22 |
| Lencana netral gelap (`foreground` di `muted`) | 12,12 |

Semua di atas 4,5. Punggung tidak berubah antara tema, jadi sama di mode gelap.

## T7 dan T8: Baca, Kata bertab, Vocab Lab (spek 12)

- Baca `/baca`: pencarian buku (OpenLibrary, Gutendex, Internet Archive) dengan Rak bacaan dari `reading_sessions`. `/gutenberg` mengalihkan ke sini; pembaca `/gutenberg/[id]` tidak berubah.
- Kata `/kata` bertab: Kata, Vocab Lab, Grammar (Dasar A1-A2, Intermediate B1-B2, Pro C1-C2, kelompok kosong disembunyikan), Teks (Library teks, Buat & Tambah Teks, OCR Lens), plus daftar Alat kata. `/library`, `/english-lab/grammar`, `/english-lab/flashcard` mengalihkan (diuji langsung, query `?q=&level=` ikut). Menu, Sidebar, Ctrl+K, dan rooms menunjuk lokasi baru; rute lama tetap sah di `allRoomPaths` karena pelajaran lama menyebutnya di `tool_paths`.
- Idiom: tabel kosong di produksi, kartu menulis "Daftar idiom sedang disiapkan. Kamu bisa menambah idiom sendiri." dan tetap tertaut ke `/idioms` (halaman itu punya formulir tambah). Isi tidak dikarang.
- Vocab Lab `/kata/lab`, API `/api/vocab-lab`: tanpa AI, tanpa migrasi. SRS lewat `lib/srs-review.ts`, dipakai juga oleh `/api/review` (satu algoritma). Kosakata Inti memakai `translation_id`, jatuh ke `definition_en` bila kolom belum ada.
- Tes baru: `vocab-lab` (19), `kata-tabs` (9); tes lama diperbarui: `vocab-hub`, `primary-nav`, `menu-coverage`, `feature-search`, `tool-categories`, `next-step`, `antislop-a7`, `internet-archive` (jalur berkas dan lokasi baru).
- Terjemahkan (V2): data hanya punya kalimat contoh Inggris, jadi pengguna menulis arti kata yang ditebalkan, dinilai longgar (huruf, tanda baca, alternatif arti). Belum ada pasangan kalimat Inggris-Indonesia.
- SRS dikirim sekali di akhir sesi pertama; "Ulang yang salah" hanya latihan tambahan.
- Tidak ada tabel `vocab_lab_sessions` (V8 opsional).
