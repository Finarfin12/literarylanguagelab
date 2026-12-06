# Label ikon HP ? v0.5.8

PR #11, branch `v6/label-ikon`, diselaraskan dengan main `f0a4a4e` (0.5.7). Tidak mengembalikan lensa lama dan tidak mengubah database.

## Perubahan

- IconButton/IconLink bersama: hover, fokus keyboard, tekan lama sentuh 450 ms; ketuk biasa langsung menjalankan aksi. Tekan lama menahan klik; gerak lebih dari 10 px membatalkan. Tooltip portal tutup setelah 1,5 detik, sentuhan di luar, Escape, atau gulir. Aria-label sama dengan keterangan; tanpa title ganda.
- Label utama HP tetap terlihat: Kosakata bab, Simpan, Dengarkan, Bedah sintaksis, Tongkat Ajaib. Panduan pertama tiga detik diingat per perangkat dan bisa diulang dari Bantuan.
- Panel WordLookupSidebar mempertahankan 11 lensa dalam 4 kelompok, Kutipan di buku ini, sumber/galat, dan logika respons terbaru main. Kontrol pelafalan/tutup memakai IconButton; kecocokan lensa ditandai dengan teks dan deskripsi aksesibel, bukan title khusus hover.
- TextDisplay mempertahankan CEFR A1?C1 dan identitas konteks buku. SentenceAnalysisSidebar mempertahankan satu AbortController, cache mode:level, serta tab Bunyi. Kontrol tutup berukuran 44 ? 44.
- README EN (bahasa Inggris)/ID, CHANGELOG, FAQ, APP_DOCS dan package/lock diselaraskan ke 0.5.8.

## Bukti pada kode gabungan

- Unit: **69/69 berkas** lulus (termasuk tip, lensa, kutipan buku, simplify, dan route simplify).
- TypeScript: exit **0**, `L8-tsc-exit.txt`.
- Build final webpack: exit **0**; lihat `L8-build-final.txt` dan `L8-build-exit.txt` di folder bukti.
- ESLint dibanding main f0a4a4e: **330 ? 330**, temuan baru **0**. Berkas JSON before/after dan `L8-lint-comparison.json`.
- Playwright utama: **84/84** (375 ? 812 touch Pixel 7 dan 1280 ? 900 desktop; terang/gelap). Tekan lama tanpa aksi, tap langsung, hover/fokus/Escape, gerak/cancel, kedaluwarsa/dismissal, label/target 44 px, panduan sekali/replay.
- Playwright tambahan panel baru: **56/56**; 11 lensa/4 kelompok, tanpa Lyricism/Metaphors lama, Kutipan di buku ini, kontrol pelafalan/tutup (hold/tap pada HP, hover/fokus desktop), target 44 px, tanpa title, dan Teks sesuai level tetap tersedia. Escape pada panel memang menutup panel; pemeriksaan fokus memakai blur untuk melanjutkan pengujian kontrol lain.
- Audit AST non-admin: **0** title mentah pada button/IconButton/IconLink; **57** keterangan statis, semuanya maksimal tiga kata dan tanpa kurung.
- Bukti di `C:/Users/atrione/OpenBot/Shared/lll-alur-v6/hasil/L8-*`: unit, tsc, lint, build, browser/panel JSON dan script, audit, screenshot HP/desktop terang/gelap. Screenshot HP panel dan desktop tooltip ditinjau visual.

## Data uji dan batas

Seluruh autentikasi/data memakai server Supabase palsu lokal (127.0.0.1:54321), dummy credentials dan email example.test. Buku serta lookup dipalsukan; tidak ada panggilan AI/Datamuse nyata, email nyata, akun atau data produksi yang dibuat. Tidak mengakses database produksi, sesuai batas tugas. Tidak ada database SQL dalam sesi ini, sehingga **tidak ada hitungan SQL 0 yang dijalankan atau diklaim**. Akun/data uji persisten yang dibuat: **0**; server lokal dan browser ditutup setelah sesi, bukti listener di L8-cleanup.json. Fixture statis dan worktree audit tetap disimpan sebagai bukti, bukan akun aktif.

Belum diuji: perangkat Android/iOS fisik, Safari/Firefox, screen reader, login Preview, AI/Datamuse nyata, serta interaksi GUI seluruh halaman yang dimigrasikan. Preview hanya diperiksa lewat status deployment; tidak meminta login/takeover. Tidak merge PR.
