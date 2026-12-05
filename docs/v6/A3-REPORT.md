# A3 laporan: Profil, Kata hari ini, judul Rak bacaan, Pinjam (v0.3.2)

Branch `v6/a3-profil`. Spek: [15-Profil.md](./15-Profil.md), [08-IA-Pinjam.md](./08-IA-Pinjam.md).

## Keputusan yang perlu diketahui
- **Tes Naik Level:** `levelTestAccess` (lib/levels.ts) memisahkan kesiapan (informasi) dari akses (hanya masa jeda). `loadLevelUpTarget` (saran di Beranda dan Peta) sengaja tetap meminta kesiapan lengkap agar Beranda tidak mendesak; akses tes memakai `loadLevelTestAccess`. API level-test tidak lagi menolak karena kesiapan.
- **Aktivitas:** `activity_logs.action_type` berisi teks bebas berbahasa Inggris dari banyak rute; `activityText` menerjemahkan pola yang dikenal dan menampilkan "Aktivitas belajar" untuk yang lain, tidak pernah teks mentah.
- **Kata hari ini:** pemilihan dan arti dari `core_words.translation_id` (jatuh ke `definition_en` bila kolom belum ada). Panel mengajarkan kata dari kartu lewat `?word=`.
- **Judul Rak bacaan:** /api/gutenberg/[id] sudah berbatas 5 detik; pembaca memakai urutan parameter rak, Gutendex, header teks.
- **Pinjam:** penyaring `ebook_access:borrowable` ditaruh di query OpenLibrary (diuji langsung: semua hasil borrowable).

## Belum diuji
Login nyata di Preview; Gutendex live; panggilan AI untuk pelajaran Kata hari ini (0 panggilan AI di uji lokal); pengguna dengan data produksi.
