# 00 Konsep Desain — Literary Language Lab v6 "Alur Mudah"

Basis: `main` 409fa40. Acuan pola: **navia.id** (alur belajar) dan **agentiquette.dev** (gaya visual). Keduanya hanya acuan pola. Teks, ilustrasi, maskot, nama fitur, dan susunan materi LLL harus orisinal (§Yang tidak ditiru).

## Masalah (dari kode + data produksi 5 Des 2026)
- Tiga jalur belajar sejajar (Kursus Dasar 12 unit, Modul Belajar 30 mata pelajaran / 150 pelajaran, ±60 alat lepas) tanpa satu jawaban "aku harus ke mana?".
- Item yang sama di banyak pintu; fungsi serupa dengan nama berbeda (05-Audit-Fitur).
- Alat analisis harus disalin-tempel dari pembaca, padahal **Word Lookup di pembaca adalah fitur yang paling banyak dipakai** (>120 log).
- 6 akun, 0 aktif 30 hari terakhir: aplikasi belum punya "jalan masuk" yang membuat orang kembali.

## Prinsip v6
1. **Satu peta belajar** A0 → Lanjut, modul bernomor, posisi selalu terlihat (pola Navia).
2. **Latihan menempel ke modul**, alat datang ke teks.
3. **Tanpa game**: tanpa streak, poin, peringkat, mini game, dan tanpa fitur yang terkunci oleh kebiasaan. Yang ada hanya progres.
4. **Ramah pemula**: tutorial awal bersama maskot, satu langkah berikutnya.
5. **Identitas sastra + ilustrasi**: huruf serif Alegreya dan palet DESIGN.md v4 tetap, ditambah maskot **Kala**, ikon level berwarna, dan animasi halus.
6. **Sembunyikan, jangan hapus.**

## Navigasi
```
HP:  Beranda · Belajar · Baca · Kata · Menu
Desktop Sidebar: Beranda · Belajar (Peta) · Baca · Kata │ Terjemahkan · Kotak alat · Tanya Kala · Komunitas(di Lainnya) · Profil · Pengaturan
```

## Peta Belajar (`/belajar`) — pola Navia, isi LLL
```
┌ PETA BELAJAR ─────────────────────────────────────────────┐
│ Modul 7 dari 42 · Level A1 · 38% menuju A2      [Lanjutkan]│
│ ✓ Selesai: Salam & perkenalan                              │
│ ● Sekarang: Tempat & waktu (in/on/at)                      │
│ ○ Berikutnya: Milikku, milikmu                             │
└────────────────────────────────────────────────────────────┘
[🔍 Cari di materi  Ctrl K]
▾ A0  Fondasi Bunyi & Huruf        2/2   (ikon level hijau)
▾ A1  Kalimat Sehari-hari          3/6
     A1.1 ✓  A1.2 ✓  A1.3 ●  A1.4 ○ …   tiap modul: latihan pendukung
▸ A2  Bercerita Masa Lalu & Rencana 0/4
── Gerbang: Tes Naik Level → B1 ──
▸ Fondasi  · Transisi · Pendalaman · Lanjut   (Modul Belajar, 30 mata pelajaran)
```
Penomoran `A1.3` dan "Modul N dari M" dihitung dari data (`course_units` + `study_subjects`), bukan angka tetap. Semua modul bisa dibuka (tidak dikunci).

## Halaman pelajaran — pola Agentiquette
```
← Peta   A1.3 · 6 menit baca                       [Salin]
Tempat & waktu (in/on/at)
┌ Kenapa ini penting? ───────────────┐  (Kala kecil di pojok)
│ Preposisi kecil, salahnya sering…  │
└────────────────────────────────────┘
Penjelasan … kata [preposition]ⁱ ← sentuh: penjelasan istilah muncul
[ Diagram bertahap  ◀ 1/3 ▶ ]  in → on → at, animasi per langkah
🔊 Dengar (normal / lambat)
Latihan modul (6 soal: isian, susun kalimat, perbaiki kesalahan)
Refleksi: "Tulis satu kalimat tentang jadwalmu memakai on."  (disimpan pribadi)
[Tanya Kala tentang pelajaran ini]
Umpan balik: Apa yang membingungkan? [Kirim]
Berikutnya: A1.4 Milikku, milikmu →
```

## Tutorial awal (pengguna baru, setelah onboarding)
Lima langkah sorotan (spotlight), dipandu Kala, dan bisa dilewati atau diulang dari Bantuan:
1. "Ini Peta Belajarmu. Tanda ● adalah posisimu sekarang."
2. "Tombol Lanjutkan selalu membawamu ke langkah berikutnya."
3. "Di Baca, pilih kalimat mana pun lalu ketuk **Alat** untuk arti, nada, atau idiom."
4. "Kata yang kamu simpan berkumpul di **Kata** dan diulang otomatis."
5. "Bingung? Ketuk **Tanya Kala** di pelajaran mana pun."

## Sistem ilustrasi (keputusan: **SVG manual**)
- **Kala**: buku kecil hijau `#2FA16B`, halaman krem `#F6F2E9`, garis tinta `#1F2420`, pita pembatas `#F0A65A`, pipi `#F2A0A0`. Acuan bentuk: `maskot/kala-vektor-manual.svg`.
- Enam pose: **menyapa** (tutorial, Beranda), **berpikir** (Tanya Kala, memuat), **merayakan** (modul selesai), **bingung** (galat, kosong), **membaca** (Baca), **tidur** (data kosong).
- Ikon level A0–C1 dan tahap Fondasi–Lanjut: bentuk sederhana berwarna dengan garis tinta yang sama.
- Animasi halus (kedip, lambai, ikon level bergeser saat muncul); **mati bila `prefers-reduced-motion`**.
- Aturan visual: garis luar 8–12 px pada viewBox 512, tepi rapi tanpa gerigi, maksimal 6 warna per ilustrasi, setiap file ≤ 8 KB, tanpa teks di dalam gambar, maskot tidak menutupi tombol atau teks, dan kontras teks tetap mengikuti DESIGN.md.

## Yang tidak ditiru (agar tidak 100% sama)
- Navia: nama "Navi"/"Learning Buddy", 112 modul dan judulnya, kartu pencapaian, mini game, streak, sesi alumni, dan teks pemasaran. LLL memakai data materinya sendiri dan fokus sastra/terjemah.
- Agentiquette: maskot berkacamata, busur kartu ikon, tata letak beranda, font sans, dan semua gambarnya. LLL hanya mengambil pola "diagram bertahap", "istilah yang bisa disentuh", "kenapa ini penting", waktu baca, dan umpan balik per bab.
- Simulasi ujian: soal orisinal dengan **format mirip** ujian standar; tidak memakai soal resmi, logo, atau nama merek ujian sebagai klaim, dan tidak mengklaim skor resmi.

## Pembeda LLL
Bacaan sastra berjenjang dengan panel Alat, Kesalahan Umum dan Pasangan Bunyi khas penutur Indonesia, jalur lanjut ke kajian sastra dan penerjemahan, serta maskot Kala.
