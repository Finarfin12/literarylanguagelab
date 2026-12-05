# 05 Audit Relevansi Fitur (5 Des 2026)

Dasar penilaian: kode `main` 409fa40 (deskripsi menu, prompt di `lib/tools-config.ts`, isi halaman) dan tujuan v6 (pemula sebagai pengguna utama). **Belum memakai data pemakaian**; database produksi tidak terhubung. Hasil kueri di 04-Test-Plan dapat mengubah kelompok C.

## A. Inti — tulang punggung, tetap tampil (±20)
Kursus Dasar, Modul Belajar, Grammar Dasar, Frasa harian, Kesalahan Umum, Pasangan Bunyi, Kosakata Inti, Review (SRS), Vocabulary Bank, Idiom Library, Teks berjenjang + Buku klasik + pembaca (Word Lookup), Kamus A-Z, OCR Lens, Placement Test, Tes Naik Level, Dialogue Simulator, Listening Test, Pronunciation Clinic, Latihan Skimming & Scanning, Translation Workshop, Ruang Kerja Segmen, Translation Memory, Glossary, LingoWise AI.

## B. Berguna tetapi tumpang tindih — gabung sebagai mode/tab (route lama tetap, dialihkan atau ditautkan)
| Gabung | Menjadi | Alasan |
|---|---|---|
| Flashcard SRS + Review | Review dengan mode **Kartu** | Dua antarmuka untuk antrean SRS yang sama |
| Grammar Clinic + Grammar Dasar | Topik grammar dengan tab **Latihan** | Pemula tidak tahu bedanya |
| Lexicon Search + Vocabulary Bank | Kolom cari di hub Kata | Sama-sama mencari di koleksi kata |
| Tone & Gaya + Vibe Translator + Sentiment Spectrum | **Nada & suasana** (Tone & Gaya sudah punya mode deteksi/ubah) | Tiga alat menjawab "apa nadanya?" |
| Writing Assistant + Paraphrase + Sentence Architect + Essay Auditor | **Bantu menulis** dengan mode Perbaiki · Parafrase · Bedah kalimat · Audit esai | Empat pintu untuk satu kebutuhan |
| Comparator + Parallel Text | Comparator | Parallel Text hanya dua kotak tempel manual |
| Semantic Map + Semantic Visual | Semantic Map | Lihat C/D |
| Idiom & Metaphor Detector, Nuance Detector, Difficulty Predictor, Literary Synonyms, Rhetorical Spotter, Diction Lab, Conflict Mapper, Critical Lens | Panel **Alat** di pembaca (02-Arsitektur) | Paling berguna saat menempel ke teks yang sedang dibaca |

## C. Kurang relevan untuk misi/pemula — sembunyikan ke Kotak alat
Poem to Palette, Imagery Sketcher, Semantic Visual, Plot Twist, Character Monologue, Metaphor Generator, Era Translator, Mood Transformer, Portfolio Case Study Generator, Translation Timelapse (log revisi manual; riwayat sudah ada di Ruang Kerja Segmen), Slang Decoder, Story Quiz, Imagery Grader.
Tetap dapat dibuka dari Kotak alat, Ctrl+K, dan panel Alat (grup Ubah) untuk pengguna B1+.

## D. Label tidak sesuai isi — wajib diperbaiki (melanggar prinsip v5 P5 "jujur soal kemampuan")
| Alat | Label sekarang | Yang sebenarnya dilakukan prompt | Perbaikan |
|---|---|---|---|
| Semantic Visual | "Visualisasi hubungan makna antar kata" | Membuat 3 prompt gambar gaya Midjourney | Ganti label: "Prompt gambar dari teks" |
| Imagery Sketcher | "Ubah citraan dalam teks menjadi sketsa" | Deskripsi moodboard berupa teks, tanpa gambar | Ganti label: "Moodboard citraan (teks)" |
| Sentence Architect | "Susun kalimat yang lebih kuat dan bervariasi" | Membedah subjek, predikat, objek, dan ritme kalimat | Ganti label: "Bedah struktur kalimat" |
| Sentiment Spectrum | "Lihat sebaran sentimen sepanjang teks" | Satu metafora warna untuk seluruh teks | Ganti label: "Warna emosi teks" |
| Poem to Palette | — | Prompt bertentangan: "EXACTLY 5 HEX" sekaligus "Markdown dua bahasa" | Perbaiki prompt agar konsisten |
| Time Traveler | "Lihat bagaimana kata berubah makna" | Etimologi karangan AI tanpa sumber | Tambahkan keterangan "Perkiraan AI, periksa di kamus etimologi" |

## E. Komunitas (Forum, Reading Clubs, Jejaring Pembaca, Shared Annotations, Pesan)
Relevan hanya bila ada cukup pengguna aktif; ruang yang kosong justru membuat aplikasi terasa sepi bagi pemula. Jumlah pengguna aktif belum diketahui (perlu data pemilik). Usulan: satu halaman Komunitas bertab (route lama tetap), tidak tampil di Beranda pemula.

## Ringkasan dampak
62 item menu → ±20 inti di navigasi, ±13 lewat panel Alat/mode, ±13 di Kotak alat. Tidak ada route atau data yang dihapus.
