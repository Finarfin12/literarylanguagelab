# Teks sesuai level — QA 0.5.6

Status: implementasi selesai, verifikasi Preview dan evaluasi AI nyata menunggu akses. Jangan merge sebelum butir tersebut ditutup. Migrasi 0035 belum dipasang; 0034 tetap dicadangkan untuk OAuth.

Penyelarasan berikutnya menggabungkan main `4c53a24` (audit S6–S7, 0.5.5) tanpa menulis ulang riwayat branch. Versi 0.5.6 tetap tersedia; kedua README mempertahankan dokumentasi audit dan pembaca. TypeScript kembali exit 0, unit 66/66, lint tetap 334 dengan tambahan 0. Tanda baca UTF-8 pada dokumentasi level diperbaiki. Video promo tidak disentuh.

## 1. Aturan dan input

`tests/simplify.test.mts` memeriksa default A1→A1, A2→A1, B1→A2, B2→B1, C1→B2, C2→C1, null/invalid→A2; prompt tiap level, aturan mempertahankan alur/dialog, daftar retry maksimal 12 kata, validasi A1–C1 dan teks maksimal 2.000 karakter. Band/target diimpor dari `graded-check`, tanpa mengubah angka admin. Batas kalimat merupakan panduan editorial produk, bukan sertifikasi CEFR.

## 2. Route, cache, dan retry

`tests/simplify-route.test.mts` menjalankan route dan service nyata dengan auth/provider/transport Supabase palsu. Teruji: miss satu panggilan AI, hit nol panggilan dan nol kuota tambahan, retry dua panggilan dan hasil terbaik disimpan, seluruh tiga halaman fixture NGSL (2.101 kata) dimuat lalu dicache per instance, fallback saat tabel belum terpasang, JSON/input tidak valid 400, dan jalur lookup Simplify memakai service serta feature `simplify-text` yang sama.

Uji engine juga mencakup hash teks persis (spasi berbeda berarti miss), versi aturan berbeda berarti miss, cache salah level ditolak, retry lebih buruk mempertahankan hasil pertama, daftar kata tidak tersedia menghasilkan status belum diperiksa, dan C1 tanpa persentase.

## 3. Evaluasi 15 keluaran AI nyata

Belum dijalankan. Rencana: satu paragraf masing-masing Alice's Adventures in Wonderland (Gutenberg 11), Pride and Prejudice (1342), dan Frankenstein (84), dikirim ke kelima level pada Preview. Belum ada hasil rata-rata panjang kalimat/cakupan atau contoh A1/B2 nyata. Tidak menyatakan panjang kalimat monoton maupun target terpenuhi.

Ketiga paragraf asli sudah diambil dari berkas teks publik Gutenberg dan disimpan bersama URL sumber dalam `level-work/evaluation-inputs.json`; masing-masing di bawah 2.000 karakter. Status berkas adalah prepared-not-executed. Browser Preview masih terkunci oleh login Vercel dan kartu takeover menunggu pengguna; tidak mencoba melewati proteksi.

Panggilan provider nyata untuk sesi ini: 0 sejauh laporan awal; biaya nyata: 0. Semua keluaran pada screenshot lokal adalah fixture, bukan bukti kualitas AI. Jumlah panggilan, penggunaan token/biaya yang tersedia, dan contoh akan ditambahkan setelah Preview dapat diuji.

## 4. Browser lokal

Playwright Chrome headless dengan profil terisolasi, lebar 375 dan 1280, terang dan gelap: 20/20 skenario lulus. Mencakup nama baru, lima label level, default A1 untuk profil A2, tinggi select ≥44px, tidak ada overflow horizontal, tiga layout, lencana cakupan/di atas level/C1 tanpa angka, penyimpanan per buku setelah reload, pembatalan respons A1 lambat saat pindah C1, dan Analisis memakai B2 walau mode baca mati. Tidak menguji perangkat fisik atau Safari/Firefox.

Screenshot `level-{375,1280}-{light,dark}.png` dan `level-analysis-{375,1280}-{light,dark}.png`, harness, permintaan fixture, dan hasil JSON berada di `C:/Users/atrione/OpenBot/Shared/lll-alur-v6/hasil/level-work`. Tidak menimpa bukti TK. Screenshot bukan hasil model asli.

## 5. Pemeriksaan proyek

- TypeScript: exit 0.
- ESLint penuh: 334→334 temuan, tambahan 0; exit 1 berasal dari temuan lama.
- Build produksi Webpack: exit 0. Build default Turbopack lokal gagal karena junction node_modules menunjuk keluar root worktree; tidak ada perubahan konfigurasi produk untuk mengakalinya. Preview memakai instalasi dependency normal.
- Seluruh unit suite: **66/66 berkas lulus**, termasuk kedua berkas uji simplify. Browser akhir: **20/20**, tanpa page error; 48 request simplify/lookup palsu, tanpa provider nyata.

## 6. Database, biaya, dan pembersihan

Tidak membuat akun uji, mengubah profil nyata, mengirim email, atau menerapkan migrasi produksi. SQL read-only pada proyek `ntrhewuzyjnzjoareere` menunjukkan `to_regclass('public.simplified_paragraphs') = null` dan akun dengan email `@example.test` atau `.invalid` = **0**. Karena belum ada tabel, cache persisten belum tersedia. Route tetap berfungsi lewat fallback yang diuji.

Migrasi 0035 menyediakan PK hash/level/versi, CHECK level, RLS, pencabutan akses public/anon/authenticated, grant service_role, dan komentar rollback. Pemasangan membutuhkan persetujuan pemilik sebelum merge. Pembersihan server/browser lokal dan SQL penutup dilaporkan pada bukti akhir.
