# QA Mitigasi Placement: hasil saran, pilihan manual

Versi: 0.5.11. Baseline: main `7d7e4c66fdda4701e49d164327b93066de994be3`.
Branch: `v6/placement-advisory`. Empat dokumen koordinator `29-Mitigasi-Placement` dibaca sebelum implementasi. Ini mitigasi sementara; bukan perubahan algoritme R1b dan bukan validasi CEFR.

## Perubahan dan rollout

- Submit hanya memanggil `placement_submit_advisory_v1`; hasil baru memuat `resultVersion: placement-advisory-v1`, sedangkan `instrumentVersion` tetap karena algoritme tidak berubah.
- RPC baru mengunci sesi, memeriksa pemilik, expiry, CAS, kelengkapan dan versi hasil, lalu hanya mengubah result/status/submitted_at/version sesi. Replay mengembalikan hasil tersimpan, termasuk sesi historis, tanpa menerapkan level.
- `placement_write` lama tetap persis semula untuk kompatibilitas aplikasi lama. Aplikasi baru memakainya hanya dengan `p_result: null` untuk soal/jawaban. Tidak ada fallback finalisasi lama jika RPC baru belum terpasang.
- Aksi `set_level` yang ada tetap kontrak manual eksplisit. RPC service-only `placement_choose_level_v1` menyatukan update profil, reset skill lama dan riwayat `manual` dalam transaksi agar kegagalan profil atau riwayat tidak menghasilkan sukses parsial. Tidak menambahkan evidence atau menulis hasil tes sebagai pilihan manual.
- UI menampilkan Saran titik awal belajar, catatan perkiraan, level profil aktual, selector kosong dan Gunakan level pilihan. Nilai saran maupun profil tidak mengisi pilihan. Selama resume/penyimpanan, kontrol dinonaktifkan. Galat tetap tampil dan pilihan dapat dicoba ulang; hasil manual berlabel terpisah.
- Migrasi aditif `0038_placement_advisory.sql` BELUM dipasang produksi. Koordinator harus memasangnya sebelum merge/deploy aplikasi baru. RPC lama tetap bisa mengubah profil bila aplikasi lama masih aktif; pencabutannya adalah keputusan rollout terpisah. Tidak ada migrasi massal profil/hasil lama.
- README EN/ID, CHANGELOG, FAQ, APP_DOCS, package dan lock diperbarui. Tidak ada manifest plugin, dependensi atau layanan baru.

## Hasil per skenario Test Plan

| Skenario | Hasil dan bukti |
| --- | --- |
| Submit lengkap, replay, dua submit paralel | Lulus. Fixture profil A2, skill Reading B1, evidence dan riwayat diketahui; snapshot lengkap profil/skill/history/evidence serta log update profil identik sebelum/sesudah. Satu sesi submitted dan hasil kedua pemanggil identik. |
| SQL ownership, expiry, CAS, incomplete, versi | Lulus. Pemilik lain ditolak, sesi lewat waktu ditolak, versi stale ditolak, jawaban belum lengkap ditolak, hasil tanpa versi saran ditolak. |
| Transaksi gagal | Lulus. Trigger kegagalan update sesi membatalkan finalisasi; sesi tetap open dan profil/riwayat tetap. Retry setelah trigger dilepas berhasil. Trigger kegagalan profil dan kegagalan riwayat manual menghasilkan HTTP 503 dan rollback. |
| RLS dan akses | Lulus. RLS placement_sessions tetap aktif; anon/authenticated tidak dapat membaca tabel atau menjalankan empat RPC lama/baru. Hak execute kedua RPC baru hanya untuk service_role sesuai pemeriksaan privilege. |
| Manual eksplisit | Lulus. Selector awal dan hasil kosong, apply disabled tanpa pilihan. Submit hasil tidak mengirim set_level. Pilih B1, klik eksplisit, profil berubah dengan sumber manual, skill reset mengikuti perilaku lama, evidence tetap. Level tidak valid ditolak. |
| Galat manual dan respons lambat | Lulus. HTTP 503 tidak menampilkan hasil manual/sukses; profil tetap, pilihan dipertahankan. Kontrol dikunci saat loading dan resume; respons resume tidak menimpa aksi manual baru. |
| Hasil historis dan baru | Lulus. Keduanya tampil sebagai saran; setelah pengguna memilih B1, pembukaan ulang hasil C1 tidak mengubah B1 atau mengisi selector. RPC baru tidak menulis ulang versi/hasil historis. |
| Rollout kompatibel | Lulus lokal. Definisi placement_write sebelum/sesudah 0038 identik. Pemanggilan finalisasi aplikasi lama masih bekerja. Rename sementara RPC saran untuk simulasi migrasi belum terpasang menghasilkan 503 tanpa fallback/submit. Produksi tidak diakses. |
| R1a | Lulus. Auth, penolakan payload skor/lastLevel/aksi lama/prototype, proyeksi tanpa kunci sebelum jawaban tersimpan, resume tanpa regenerasi, index/opsi/urutan, jawaban replay berbeda, kegagalan generator, rate limit, expiry, CAS generasi dan jawaban tetap diuji. |
| Algoritme/bobot/bank | Lulus regresi sintetis 1.024/1.024 pola: target adaptif, skor dan label identik dengan baseline. Ini kesetaraan kode, bukan bukti akurasi CEFR. Generator tidak diubah. |
| Tes Naik Level | Lulus 6/6 pada route asli dengan transport fixture: syarat level awal, start, kunci tersaring, grading/promosi, replay dan cooldown. Berkas route dan aturan level tidak berubah. |
| Tampilan 375/1280 terang/gelap | Lulus 205 pemeriksaan browser; 24 screenshot hasil saran, pilihan, loading, galat, sukses manual dan hasil historis. Tidak ada horizontal overflow atau pageerror. |

## Pemeriksaan umum

- `node scripts/run-tests.mjs`: 72/72 berkas lulus, termasuk test route mitigasi baru yang menguji pemilihan RPC, kegagalan migrasi, replay dan manual.
- Route asli + PostgreSQL lokal PGlite: 71/71 pemeriksaan.
- `node node_modules/typescript/bin/tsc --noEmit`: exit 0.
- `node node_modules/next/dist/bin/next build --webpack`: exit 0.
- Lint dibanding baseline: 232 error + 95 warning menjadi 232 error + 95 warning; tidak ada diagnostic baru. Lint penuh tetap exit 1 karena temuan baseline. Perbandingan memakai multiset relative file, rule, severity dan headline; absolute path/code frame diabaikan.
- Build/dev menghasilkan atau menghapus worker PWA. Worker tracked dipulihkan, berkas Workbox hasil build dibuang; tidak masuk diff. Unit dijalankan ulang setelah pemulihan dan lulus penuh. Tidak mengubah kode PWA untuk menutupi kegagalan awal fixture lingkungan ini.

## Metode dan reproduksi

Semua fixture dan jawaban sintetis, bukan data pengguna. Integration menjalankan route TypeScript asli yang ditranspile; hanya auth/provider/transport Supabase yang diganti. Transport memanggil migrasi SQL asli di PGlite. Promise.all memakai satu engine/koneksi lokal, BUKAN stress test koneksi PostgreSQL independen atau bukti performa produksi. Skema lokal menyertakan kolom yang dipakai dan trigger pencatat update; tidak mereplikasi seluruh schema dan trigger produksi.

Direktori bukti: `C:/Users/atrione/OpenBot/Shared/lll-alur-v6/hasil/placement-advisory-qa`.

Dari worktree, dengan dependensi lokal yang sudah tersedia:

```powershell
node ../placement-advisory-qa/integration.cjs .
node ../placement-advisory-qa/algorithm-regression.cjs
node ../placement-advisory-qa/level-regression.cjs
node ../placement-advisory-qa/browser.cjs
```

Integration membutuhkan TypeScript lokal dan PGlite pada path eksplisit di skrip; browser memakai Playwright lokal dan Chrome headless. Browser membutuhkan server Next lokal3125 dengan HTTP Supabase mock54323, env URL/key sintetis; tidak memakai credential produksi. Jangan menjalankan skrip browser terhadap produksi. Unit/typecheck/build dapat dijalankan dari worktree dengan dependensi proyek. Baseline Git untuk regresi algoritme dipin pada SHA di atas.

Bukti mentah: `integration-results.json`, `integration.log`, `algorithm-regression.json`, `level-regression-results.json`, `browser-results.json`, `lint-before.json`, `lint-after.json`, `lint-comparison.json`, `tsc.txt`, `build.txt`, `unit.txt`, `cleanup-sql.json`, `cleanup.json`, `unchanged-regression-files.json`.

Screenshot: `{375,1280}-{light,dark}-{suggestion,choice,loading,error,manual,historical}.png`. Screenshot HP gelap hasil saran dan desktop terang galat diperiksa visual; pesan galat dan kontrol terlihat.

## Cleanup dan batas

SQL lokal akhir: auth.users=0, profiles=0, placement_sessions=0, placement_test_results=0, level_history=0, skill_evidence=0, profile_writes=0. Semua akun fixture lokal memakai example.test. Engine ditutup di finally. Ini bukti SQL LOKAL, bukan klaim cleanup SQL produksi. Tidak membuat akun atau mengakses database produksi. HTTP mock overrides kosong, context/browser ditutup dan server uji3125/54323 dihentikan.

38 panggilan generator mock; AI nyata=0, email=0, biaya panggilan=0. Login Preview/takeover, perangkat fisik, Safari/Firefox, AI/TTS nyata, koneksi SQL independen, serta migrasi dan deploy produksi tidak diuji. Build Preview dipantau lewat GitHub/Vercel setelah push dan status final dilaporkan pada PR. Tidak mengklaim CEFR valid atau kemampuan speaking/writing terukur.
