# 01 PRD — Literary Language Lab v6 "Alur Mudah"

| | |
|---|---|
| Tanggal | 5 Desember 2026 |
| Basis | `main` 409fa40 |
| Repo | github.com/Finarfin12/literarylanguagelab · produksi `literarylanguagelab.my.id` · Supabase `ntrhewuzyjnzjoareere` |
| Konsep | [00-Konsep-Desain.md](00-Konsep-Desain.md) · audit [05-Audit-Fitur.md](05-Audit-Fitur.md) · maskot `maskot/` |

## Keputusan pemilik
| ID | Keputusan (tanggal) |
|---|---|
| D1 | Arah **alat datang ke teks**; Kursus + Modul menjadi satu jalur (4 Des) |
| D2 | Alat jarang dipakai **disembunyikan, tidak dihapus** (4 Des) |
| D3 | Pengguna utama: **pemula bahasa Inggris** (4 Des) |
| D4 | Pembelajaran **mengikuti pola Navia**, dinamis dengan ilustrasi lucu ala Agentiquette, **tidak 100% sama** (5 Des) |
| D5 | **Tanpa game**: hanya progres dan isi belajar; tanpa streak dan tanpa fitur yang terbuka setelah streak (5 Des) |
| D6 | **Tutorial awal** untuk pengguna baru seperti Navia (5 Des) |
| D7 | Visual: **identitas sastra + ilustrasi** (5 Des) |
| D8 | Ilustrasi **SVG manual** (5 Des, setelah membandingkan dengan AI→vektor) |
| D9 | Fitur Navia yang diambil: **semua** dari daftar (Vocab & Grammar Lab, Tanya AI per pelajaran, tutor AI pemberi tugas, simulasi ujian) (5 Des) |

## Fakta produksi (dibaca 5 Des 2026, read-only)
Flag `kursus_dasar` dan `modul_belajar` **menyala**. Ada 12 unit kursus terbit, 30 mata pelajaran modul terbit (Fondasi 5, Transisi 9, Pendalaman 8, Lanjut 8), dan 150 pelajaran. Terdapat 6 akun: 0 aktif dalam 30 hari, 1 aktif dalam 90 hari. Log pemakaian alat terlalu sedikit untuk meranking alat. Flag lama `gamification` masih bernilai true (tidak dipakai kode; biarkan).

## Kriteria terima

### Navigasi & Beranda
| ID | Kriteria |
|---|---|
| K1 | Bottom nav HP: Beranda · Belajar · Baca · Kata · Menu; Sidebar desktop sesuai 00-Konsep |
| K5 | Beranda pemula (≤ A2 atau tanpa CEFR): satu kartu Langkah berikutnya, paling banyak dua kartu sekunder, sisanya di "Jelajahi lainnya". B1 ke atas: Beranda lama dengan Langkah berikutnya di atas |
| K6 | Onboarding: layar pertama tiga pilihan (Baru mulai dari nol / Sudah bisa sedikit, tes dulu / Sudah lancar, pilih level); data tersimpan sama seperti sekarang |
| K7 | Pembaca: pilih teks → aksi **Alat** → panel menjalankan alat dinamis lewat `/api/tools/dynamic` pada teks pilihan; hasil Markdown di panel yang sama + [Buka di halaman alat] |
| K8 | Pengguna ≤ A2 hanya melihat grup **Pahami** terbuka; grup lain terlipat sebagai "Alat lanjutan" |
| K9 | `/tools/[id]` menerima `?text=` untuk mengisi input (maks 4.000 karakter) |
| K10 | Hub `/kata`: jumlah tersimpan dan jatuh tempo, pintu ke Tersimpan, Review, Vocab Lab, Kosakata Inti, Idiom, Kamus |
| K11 | `/library` bertab: Teks berjenjang · Buku klasik · Tambah teks; filter level bawaan = level pengguna |
| K12–K14 | Ruang ringkas (maks 5 item per bagian + "Lihat semua di Kotak alat"), label baru, `menu-coverage` lulus |
| K15 | Tanpa dependency baru. Migrasi baru hanya yang tercantum di 02-Arsitektur §Migrasi |
| K16–K17 | Label jujur & gabungan alat sesuai 05-Audit §B–D |

### Peta Belajar (pola Navia)
| ID | Kriteria |
|---|---|
| K2 | `/belajar` menampilkan satu peta: A0–A2 dari `course_units` (urut `cefr_level`, `sort_order`), gerbang Tes Naik Level, lalu tahap Modul Fondasi→Lanjut dari `study_subjects`. Tiap modul diberi kode (`A1.3`, `F.2`) dan ditampilkan "Modul N dari M" |
| K2a | Kartu ringkasan di atas: level sekarang, % menuju level/tahap berikutnya (= modul selesai ÷ modul di level itu), Selesai · Sekarang · Berikutnya, tombol **Lanjutkan** |
| K2b | Setiap level bisa dilipat dan menampilkan "x/y"; level yang sedang dikerjakan terbuka otomatis |
| K2c | Tidak ada yang dikunci; gerbang tes hanya memberi info |
| K3 | Setiap modul menampilkan "Latihan pendukung" (grammar, frasa, pasangan bunyi, Vocab/Grammar Lab untuk modul itu) |
| K18 | Pencarian isi materi: Ctrl+K memiliki mode "Cari di materi" yang mencari judul dan isi pelajaran/unit |

### Pelajaran (pola Agentiquette)
| ID | Kriteria |
|---|---|
| K19 | Halaman pelajaran/unit menampilkan perkiraan waktu baca, kotak **Kenapa ini penting?** (dari data bila ada; bila tidak ada, kotak disembunyikan, bukan dikarang), tombol Salin, dan tautan Berikutnya |
| K20 | Komponen **Istilah**: istilah yang ditandai di konten menampilkan penjelasan singkat saat disentuh/diarahkan (popover yang bisa diakses keyboard) |
| K21 | Komponen **Diagram bertahap** (◀ 1/N ▶) untuk konten yang menyediakannya; animasi mengikuti `prefers-reduced-motion` |
| K22 | Audio normal dan lambat memakai TTS yang sudah ada |
| K23 | **Refleksi**: 1 pertanyaan per pelajaran (dari data; bawaan umum bila tidak ada), jawaban disimpan pribadi dan bisa dilihat lagi |
| K24 | **Tanya Kala**: tombol membuka LingoWise dengan konteks judul + ringkasan pelajaran; lewat `runAI` dan batas pemakaian yang ada |
| K25 | **Umpan balik per pelajaran** (teks bebas, ≤ 1.000 karakter), tersimpan dan terlihat di Admin → Konten |

### Tutorial awal
| ID | Kriteria |
|---|---|
| K26 | Setelah onboarding pertama, tur 5 langkah (00-Konsep) bersama Kala menyorot elemen nyata; tombol Lewati dan Berikutnya; dapat diulang dari Bantuan |
| K27 | Status tur tersimpan per akun (bukan per browser); tidak muncul lagi setelah selesai atau dilewati |
| K28 | Tur bisa dipakai dengan keyboard dan pembaca layar (fokus berpindah, `aria-live`), dan tidak menutup tombol yang sedang disorot |

### Latihan (pola Navia)
| ID | Kriteria |
|---|---|
| K29 | **Vocab Lab**: kata dari Review/modul dilatih dalam format kartu, pilihan ganda, pasangkan, ketik, isian rumpang, dengar-tulis, dan terjemah; memakai mesin `lib/exercises` (mcq, match, cloze, dictation) dan jadwal SRS yang ada; kata yang salah kembali lebih cepat |
| K30 | **Grammar Lab** per modul: susun kalimat (tipe `order`) dan perbaiki kesalahan (data Kesalahan Umum); penilaian tanpa AI |
| K31 | Penilaian latihan pemula tetap tanpa AI (prinsip v5 P4) |

### Tutor AI pemberi tugas
| ID | Kriteria |
|---|---|
| K32 | Setelah modul selesai, pengguna bisa meminta **tugas** dari tutor; pengguna memilih gaya tutor **Tegas · Ramah · Santai** di Pengaturan |
| K33 | Tugas memiliki batas waktu (bawaan 3 hari), dinilai lewat `runAI` dengan rubrik singkat; hasil berisi skor kualitatif, koreksi, dan **konsep lemah** |
| K34 | Konsep lemah muncul kembali di tugas berikutnya dan di Langkah berikutnya Beranda; tanpa poin atau peringkat |
| K35 | Tugas yang lewat batas waktu hanya berubah status menjadi "Terlewat" (tanpa hukuman) |

### Placement & simulasi ujian
| ID | Kriteria |
|---|---|
| K36 | Placement test bertahap: tahap A1→C1, 10 soal per tahap, lanjut ke tahap berikutnya hanya bila skor tahap ≥ ambang (bawaan 60%), berhenti otomatis; laporan per tahap; boleh diulang setelah 7 hari. Pilih level manual tetap ada |
| K37 | **Simulasi ujian** pilot: satu paket bergaya B1 (Membaca, Menyimak, Menulis) dengan timer per bagian; Membaca/Menyimak dinilai otomatis, Menulis dinilai AI dengan rubrik; riwayat skor di profil. Soal **orisinal**, label "Latihan format ujian, bukan skor resmi" |

### Ilustrasi
| ID | Kriteria |
|---|---|
| K38 | Enam pose Kala + ikon level A0–C1 + ikon tahap modul sebagai SVG di `public/illustrations/`, memenuhi aturan visual di 00-Konsep |
| K39 | Ilustrasi dipakai di: tutorial, Beranda (sapaan), Peta Belajar (ikon level), selesai modul (merayakan), layar kosong/galat (bingung/tidur), dan Tanya Kala (berpikir) |

## Non-goals
Game, streak, poin, peringkat, mini game, sesi alumni, fitur yang terkunci oleh kebiasaan, menghapus route/data, redesign huruf/warna, ujian berlisensi resmi, panel pra-terjemah di Ruang Kerja Segmen (v6.1).

## Pertanyaan terbuka
| ID | Pertanyaan | Rekomendasi (dipakai bila tidak dijawab) |
|---|---|---|
| Q1 | Tab HP Kamus & Grammar diganti Belajar & Kata? | **Ya**: Kamus masuk Kata, Grammar masuk Belajar |
| Q3 | Urutan alat di ruang | Urutan bawaan, karena data pemakaian terlalu sedikit |
| Q4 | Komunitas (6 akun, 0 aktif) | Satukan bertab dan taruh di Menu → Lainnya; tidak tampil di Beranda |
| Q5 | Pemetaan tahap Modul ke level: Fondasi≈B1, Transisi≈B1–B2, Pendalaman≈B2–C1, Lanjut≈C1 | **Jangan tampilkan label CEFR pada tahap modul**; tampilkan nama tahap saja agar tidak mengklaim level |
| Q6 | Simulasi ujian: format bergaya apa untuk pilot? | Gaya **B1 umum** tanpa nama merek ujian |
