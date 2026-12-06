# Label ikon HP — v0.5.3

Branch `v6/label-ikon`, diselaraskan dengan main `64af320` (PR #9 dan dokumentasi #10 dipertahankan). Spek 18, tanpa perubahan fungsi tombol atau halaman admin.

## Implementasi

- `components/ui/Tip.tsx` menyediakan `IconButton` dan `IconLink`, tanpa dependensi baru. Tooltip portal, posisi atas/bawah dan batas viewport, hover/fokus keyboard, tekan lama sentuh 450 ms. Ketuk biasa tidak ditunda. Tekan lama menelan klik, pergeseran lebih dari 10 px membatalkan, sentuhan di luar/Escape/gulir menutup, tooltip sentuh berakhir setelah 1,5 detik. Handler pemanggil tetap dikomposisikan, termasuk geser Tongkat Ajaib.
- `aria-label` sama dengan keterangan Indonesia, maksimal tiga kata; `title` bawaan pada tombol yang dimigrasikan dihapus. Judul non-tombol dan properti judul konten tetap ada.
- Ikon otak di kepala Gutenberg ternyata membuka kosakata bab melalui `handleGenerateVocab`, bukan arti kata: label **Kosakata bab**. Bookmark diberi label **Simpan**. Kontrol paragraf berlabel **Dengarkan** dan **Bedah sintaksis** sesuai fungsi, serta label **Tongkat Ajaib**. Target yang diperiksa di HP minimal 44 × 44 CSS px.
- Keterangan sentuh diterapkan ke tombol ber-title pada pembaca, Sidebar/TopActions/HelpButton, dan halaman non-admin terkait (forum, pesan, dikte, alat). Tombol tutup dan hapus penanda pembaca juga diberi label.
- `lib/onboarding/reader-hints.ts`: panduan HP pertama tiga detik, diingat per perangkat, ulangi lewat Bantuan lalu buka buku. Penafsiran L2/L3: label inti yang diwajibkan L2 tetap terlihat; panduan tambahan tentang tekan lama dan geser yang menghilang sesudah tiga detik. Tidak menyembunyikan kembali label inti.
- README EN sepenuhnya Inggris, README ID, CHANGELOG, FAQ Bantuan dan APP_DOCS Liter AI diperbarui; versi package/lock konsisten 0.5.3.

## Terverifikasi

- `npx tsc --noEmit`: exit 0.
- `npm test`: **62/62 berkas** lulus, termasuk `tip.test.mts` (hover, fokus, ketuk, batas 450 ms, penahanan klik, batas 1,5 detik, gerak, cancel, dismissal, disposal, status/replay panduan).
- `npm run build`: exit 0.
- ESLint penuh dibanding hasil main sebelum perubahan: **334 → 334, baru 0** (`scripts/lint-diff.mjs`). Baseline/lint final: `C:/Users/atrione/OpenBot/Shared/lll-alur-v6/hasil/R-lint-after-docs.json` dan `C:/dev/lll6-work/L-after-final.json`.
- Playwright Chrome dengan pengaturan Pixel 7, viewport 375 × 812 dan touch, serta desktop 1280 × 900, terang/gelap: **84/84**. Lima kontrol utama: tooltip sentuh, aria/name dan title, label terlihat, ukuran target; tap langsung, drag/cancel tanpa aksi, dismissal/expiry, guide pertama/reload/replay, hover/fokus/Escape desktop. Screenshot ditinjau pada HP dan desktop.
- Audit AST seluruh komponen dan halaman dashboard non-admin: **0 title mentah pada button/IconButton/IconLink**, **57 keterangan statis**, semuanya maksimal tiga kata dan tanpa kurung. Label dinamis aktif/nonaktif diuji di reader; label ruang dibatasi ke nama pendek.
- Bukti `C:/Users/atrione/OpenBot/Shared/lll-alur-v6/hasil/L-*.png`, `L-browser-results.json`, `L-title-audit.json`. Script browser/audit lokal: `C:/dev/lll6-work/pw-label.mjs`, `label-audit.cjs`.

## Data uji dan batas verifikasi

Uji browser menggunakan Supabase palsu lokal di 127.0.0.1:54321, kredensial dummy, sesi `example.test`, dan respons buku Sherlock Holmes contoh yang di-mock. Browser ditutup, server dev/mock dihentikan; sisa listener port 3123/54321 **0**. Tidak membuat akun atau data di Production dan tidak mengirim email. Tidak ada database SQL yang dipakai untuk sesi browser ini, sehingga tidak ada hitungan SQL cleanup yang dijalankan atau diklaim. Data contoh bawaan di script fixture dipertahankan, tanpa akun aktif di layanan nyata.

Belum diuji: Android/iOS fisik, menu konteks sentuh perangkat nyata, Safari/Firefox, login nyata pada Preview, keluaran AI nyata, dan seluruh halaman migrasi melalui interaksi GUI. Uji browser berfokus pada pembaca dan replay panduan; cakupan halaman lain lewat tipe, build, unit suite, lint dan audit AST. Tidak memublikasikan atau merge PR.
