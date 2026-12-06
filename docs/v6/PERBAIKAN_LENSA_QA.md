# Perbaikan lensa kata (v0.5.7): bukti QA

Branch `v6/perbaikan-lensa` dari main 4c53a24 (0.5.5). Versi 0.5.6 milik PR #17. Tanpa panggilan AI nyata dan tanpa login Preview; semua uji memakai respons sintetis dan akun `@example.test`.

| Pemeriksaan | Hasil |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| Uji unit (`node scripts/run-tests.mjs`) | 66/66 berkas lulus, termasuk `tests/book-quotes.test.mts` (12) dan `tests/lens-fix.test.mts` (24) |
| Lint dibanding main | 334 temuan lama di main, 330 sekarang (route lookup -2, WordLookupSidebar -2); tidak ada temuan baru |
| `next build --webpack` | exit 0 (rute baru `/api/lexicon`) |
| Browser (Chrome headless, HP 375 dan desktop 1280, terang dan gelap) | 32/32 lulus: 8 skenario x 4 tampilan |

Skenario browser: 4 kelompok dan 11 lensa berlabel Indonesia dengan target sentuh >= 44 px dan tanpa overflow; Kutipan di buku ini (jumlah, <= 5 kutipan dengan Bab/Hal, nol panggilan AI, lompat dan sorot, sidebar tetap); kata yang hanya muncul sekali; Peta makna dan Kolokasi rusak (pesan, Coba lagi, tanpa page error) serta 429 dan 503; Rima, Kolokasi, Peta makna dan Pelafalan berlabel Datamuse atau perkiraan AI; respons kata lama tidak menimpa kata baru dan konteks mengikuti kalimat yang diketuk; Simpan Kata tidak menyimpan galat dan menyimpan definisi ringkas; kata tugas membuka Grammar dan lensa tidak relevan diredupkan.

## Tiga bug tambahan (respons sintetis, `tests/lens-fix.test.mts` dan browser)
1. Konteks tertinggal: hasil lensa dibuang saat kata atau kalimat konteks berganti (epoch), dan permintaan membawa kalimat yang sedang dibaca.
2. Respons lama menimpa kata baru: respons dari epoch lama diabaikan, termasuk saat tiba setelah respons baru.
3. Pesan galat tersimpan lewat Simpan Kata: galat tidak pernah masuk ke definisi; yang disimpan hanya baris RINGKAS dari Fokus sastra yang berhasil.
Kombinasi ketiganya diuji dalam satu urutan.

## Belum diperiksa
- Keluaran AI dan Datamuse nyata per lensa (10 kata x 11 lensa), kecepatan, dan biaya: ditunda sesuai arahan (tanpa panggilan AI produksi). Parameter Datamuse diperiksa pada dokumentasi resmi dan lima panggilan GET manual tanpa data pengguna (IPA, rel_rhy, rel_nry, rel_jjb, rel_jja).
- Migrasi `0036_lens_answers.sql` belum diterapkan ke produksi; kode berjalan tanpa tabel.
- Pilihan bahasa lama "Indonesia" yang pernah tersimpan di Pengaturan tetap dianggap eksplisit; bawaan baru adalah "Ikuti level saya".
- Safari/Firefox dan perangkat Android/iOS nyata belum diuji; CSS Custom Highlight API bisa tidak ada, sorot kalimat jatuh ke bingkai blok.
- Bukti mentah: `C:\Users\atrione\OpenBot\Shared\lll-alur-v6\hasil\lensa-work`.
