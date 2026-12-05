# 04 Test plan (dijalankan agen pelaksana)

## Resep wajib setiap fase (`docs/HANDOFF_NEXT_SESSION.md` §6)
1. Baseline lint di HEAD bersih → `before.json`; akhir fase → `after.json`; `node scripts/lint-diff.mjs before.json after.json` exit 0.
2. `npx tsc --noEmit -p .`
3. `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:9 NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy npm run build`
4. Semua `tests/*.test.mts` (lama + baru) satu per satu: `node --experimental-transform-types --no-warnings tests/<nama>.test.mts "$(pwd -W)"`.

## Uji unit
| ID | Uji | Kriteria |
|---|---|---|
| U1 | `primary-nav`: 5 item berurutan; `/read/x`→Baca, `/vocabulary/review`→Kata, `/english-lab/grammar`→Belajar, `/tools/x`→Menu | K1 |
| U2 | `learning-path`: (a) 0 selesai → current = modul pertama A0, "Modul 1 dari M"; (b) sebagian → status done/current/todo benar, % menuju level berikutnya = selesai÷total level; (c) semua A2 selesai + `levelUpTarget` → gerbang ready; (d) flag mati → fallback; (e) tidak ada status terkunci; (f) kode `A1.3`/`F.2` unik | K2–K2c |
| U3 | `learning-path` support per modul (grammar slug, pasangan bunyi, lab) | K3 |
| U4 | `next-step`: `isBeginnerHome` (zero/A1/A2/null → true, B1 → false); uji lama tetap lulus; konsep lemah tutor muncul sebagai saran tanpa mengalahkan review jatuh tempo | K5, K34 |
| U5 | `lesson-markup`: `{{istilah|penjelasan}}`, blok `langkah` dengan 3 langkah, bagian Kenapa penting, waktu baca (400 kata → 2 menit; 10 kata → 1); markup rusak dibiarkan sebagai teks | K19–K21 |
| U6 | `tour`: 5 langkah; status `done/skipped` dari preferences; target hilang → dilewati | K26–K27 |
| U7 | `reader-tools`: semua toolId ada di `TOOLS`; ≤A2 hanya pahami terbuka | K7–K8 |
| U8 | `vocab-lab`: kata baru → kartu/mcq; kata sering benar → ketik/dikte; kata salah dijadwalkan ulang lebih cepat; tidak ada format tanpa data (mis. dikte tanpa audio teks) | K29 |
| U9 | `grammar-lab`: soal `order` dari kalimat contoh; perbaiki-kesalahan dari data Kesalahan Umum; penilaian deterministik tanpa AI | K30–K31 |
| U10 | `tutor`: aktif → terlewat setelah `due_at`; konsep lemah digabung tanpa duplikat; prompt berbeda per gaya; tidak ada poin | K32–K35 |
| U11 | `placement-stages`: berhenti di tahap dengan skor < 60%; level akhir benar; 7 hari cooldown | K36 |
| U12 | simulasi ujian: skor Membaca/Menyimak benar dari kunci server; respons halaman tidak memuat kunci jawaban | K37 |
| U13 | `menu-coverage` + `rooms` (maks 5 + hiddenCount) + `tool-labels` (05-Audit §D) | K12–K17 |
| U14 | ilustrasi: setiap SVG di `public/illustrations/` ≤ 8 KB, tanpa `<filter>`, tanpa atribut `class`, ≤ 6 warna fill berbeda | K38 |

## Uji API (tanpa DB produksi; mock Supabase/handler seperti pola uji repo)
- Semua route baru menolak tanpa login (401), menolak input di atas batas (400), dan route AI memanggil `checkRateLimit`.
- `lesson_feedback` > 1000 karakter ditolak; refleksi > 2000 ditolak.

## Uji visual (halaman uji sementara `app/zz-v6/*`, dihapus sebelum commit)
375px dan 1280px, mode terang dan gelap. Simpan di `C:\Users\atrione\OpenBot\Shared\lll-alur-v6\hasil\<fase>-<layar>-<lebar>-<tema>.png`:
- V0 lembar ilustrasi (6 pose + ikon) dan animasi mati saat reduced-motion
- V1 nav + Sidebar; V2 Beranda pemula vs B1; V3 onboarding
- V4 Peta Belajar: 0 progres, sebagian, A2 selesai (gerbang), tahap modul
- V5 halaman pelajaran lengkap (Istilah terbuka, Diagram langkah 2/3, Kenapa penting, Refleksi, Tanya Kala, Umpan balik)
- V6 tutorial: kelima langkah, termasuk tombol Lewati
- V7 Vocab Lab (3 format), Grammar Lab (susun & perbaiki)
- V8 panel Alat (pemula & B1, hasil, galat 429)
- V9 tutor: daftar, kirim, hasil dengan konsep lemah, status terlewat
- V10 placement bertahap & laporan; simulasi ujian (timer, hasil)
- V11 `/kata`, `/library` tab, Ruang II ringkas, Komunitas bertab
Periksa: tidak ada luapan horizontal di 375px, target sentuh ≥ 44px, kontras sesuai DESIGN.md, maskot tidak menutupi teks/tombol, dan fokus keyboard terlihat.

## Preview & data
- PR dengan Preview Vercel READY. Uji login di Preview hanya dengan **akun uji** bertanda `v6-uji-…@` yang dibuat untuk sesi itu; **semua data uji (akun, progres, refleksi, umpan balik, tugas tutor, percobaan tes) wajib dihapus** setelah uji, dan laporkan bukti sisa = 0.
- Dilarang mengubah data pengguna nyata, `.env*`, atau menjalankan migrasi ke produksi (koordinator yang memasang setelah tinjauan).
- Batas biaya AI saat uji: maksimal 30 panggilan `runAI` per PR.

## Format laporan
Per fase: SHA commit, hasil U/V (lulus/gagal), lint-diff, file berubah, path screenshot, URL PR + Preview, bukti pembersihan data uji, dan yang belum diuji.
