# Literary Language Lab

## Versi 0.5.2: Ruang tampil di sidebar desktop

Di desktop, sidebar kini menampilkan **Ruang I, II, III dan Koleksi saya langsung**, tidak lagi tersembunyi di bawah "Lainnya" yang tertutup. Tiap ruang bisa dibuka/ditutup beserta jumlah alatnya, isinya per seksi sama dengan `/menu` di HP (keduanya memakai satu helper, jadi angkanya selalu sama), pilihan buka/tutup diingat per perangkat, dan ruang yang memuat halaman aktif selalu terbuka. "Lainnya" hanya berisi isi Komunitas seperti di HP, dan Kotak alat tidak berubah. Saat sidebar diciutkan menjadi rel ikon: tiap ruang berupa ikon ber-tooltip yang membuka `/ruang/<slug>`.

## Versi 0.5.1: ketuk kata untuk melihat arti di HP

Di pembaca, **satu ketukan pada kata kini membuka panel arti kata di HP dan desktop**. Sebelumnya arti hanya muncul bila ada seleksi teks saat mouseup/touchend, sehingga ketukan di HP tidak melakukan apa-apa. Ketukan dibedakan dari gulir dan tekan lama (gerak lebih dari 10 px atau sentuhan lebih dari 500 ms bukan ketukan), tautan, tombol, dan tooltip idiom/budaya tetap menjalankan aksinya sendiri, dan saat Tongkat Ajaib aktif ketukan tetap menganalisis kalimat. Frasa (2 sampai 5 kata) lewat seleksi teks: panel terbuka setelah seleksi stabil 400 ms, tidak lagi bergantung pada touchend (di Chrome Android tekan lama berakhir dengan touchcancel). Kata yang dicari disorot sampai panel ditutup. Di HP panel arti kata bisa dibesarkan ke layar penuh dan ditutup dengan geser ke bawah, 16 lensa dan tombol simpan tetap terjangkau, dan ada petunjuk sekali "Ketuk kata untuk melihat artinya".

## Versi 0.5.0: MCP admin dan penyedia AI tanpa hardcode

**MCP admin.** Admin bisa mengelola aplikasi lewat klien AI (Claude Desktop, Claude Code, Codex) melalui MCP (Streamable HTTP, JSON-RPC 2.0) di `POST /api/mcp`. Di **Admin > MCP** admin membuat token akses pribadi (tampil sekali, hanya hash SHA-256 yang disimpan, berlaku 7 hari sampai 1 tahun, bisa dicabut, ada waktu terakhir dipakai) dan menyalin konfigurasi klien yang siap pakai. Alat mencakup konten (pelajaran, unit, grammar, teks, idiom kurasi, kosakata inti), AI (provider, model, sinkron model, routing fitur, ringkasan pemakaian), dan pengguna/data. Aturan keamanan: tidak ada alat yang bisa membaca atau menulis API key, tidak ada hapus akun, hapus berarti draf/arsip kecuali `delete_text` dengan `confirm: true`, setiap panggilan diaudit (100 terakhir tampil di halaman dan tersimpan di `admin_mcp_audit`), ada batas laju per token, dan token non-admin ditolak 403.

**Penyedia AI tanpa hardcode.** Menambah provider cukup memilih preset (OpenAI, Anthropic, Gemini, OpenRouter, Groq, Mistral, DeepSeek, Together, Ollama, LM Studio, atau kustom) dan mengisi API key. Setelah disimpan, koneksi diuji dan daftar model diambil otomatis; kemampuan (teks, vision, tools, suara, embedding) dan harga diisi dari metadata provider bila ada (OpenRouter, Mistral, Together) atau ditebak dari nama model, dan bisa diubah. "Sinkronkan model" menandai model yang hilang di provider sebagai nonaktif (rute jatuh ke model cadangan, dengan peringatan). Routing hanya menawarkan model aktif yang punya kemampuan yang dibutuhkan, punya aksi massal per kemampuan atau grup, dan tiap fitur bisa diuji. Model vision yang tertanam di `lib/ai/resolve.ts` sudah dihapus: OCR memakai rutenya atau model vision aktif pertama, bila tidak ada admin melihat galat yang jelas. **OpenRouter** bisa dihubungkan lewat OAuth PKCE tanpa menyalin API key.

Migrasi `0033_admin_mcp.sql` menambah tabel token dan audit (hanya ditulis; pasang manual).

## Versi 0.4.0: percakapan dengan Kala

Tanya Kala membuka tab Ngobrol, dengan delapan alat lama tetap di tab Alat analisis. Tutor mengikuti level CEFR akun dan konteks dari pelajaran, bacaan, atau kata. Ada empat contoh pertanyaan, Markdown aman, salin jawaban, dan Berhenti. Pose Kala berubah mengikuti keadaan; gerak mengikuti reduced-motion, pengaturan tampilan, dan visibilitas tab.

Riwayat terpisah per akun. Migrasi 0032 hanya ditulis untuk review; sebelum dipasang, chat tetap dapat dipakai selama halaman terbuka. Sesudah migrasi, atur fitur kala-chat di Routing AI. Berhenti menghentikan penantian di halaman, tetapi pemrosesan penyedia mungkin masih berlangsung. Liter AI di Bantuan tetap terpisah. Idiom kurasi punya filter level, arti Indonesia dan sumber kamus; Idiom milikku tetap tersedia. Migrasi 0031 sama dengan berkas koordinator. Rak memakai sampul asli dengan cadangan punggung buku; judul placeholder tidak disimpan atau ditampilkan. Bukti dan batas uji ada di [laporan A4](docs/v6/A4-REPORT.md).

## Versi 0.3.2: profil, kata hari ini, dan pinjam buku modern

**Profil** mengikuti desain buku cerita: kepala hijau bergelombang, satu kartu **Rapor level** yang menggabungkan level sekarang, lima keterampilan (tiap baris punya bilah kemajuan, bukti dalam bahasa Indonesia, dan satu tautan langkah berikutnya) serta Tes Naik Level, lalu ringkasan belajar dan aktivitas terakhir berbahasa Indonesia. Lencana, hitungan Idiom, dan jumlah pengikut di kepala dihapus (pengikut muncul di baris Komunitas kecil hanya bila ada). **Tes Naik Level selalu bisa diambil**: tanda kesiapan hanya informasi, yang menahan hanya masa jeda antar-tes dengan tanggal yang jujur.

**Kata hari ini** kini satu sumber untuk kartu di sidebar dan panelnya: kata baru dari Kosakata Inti sesuai levelmu yang belum kamu simpan (cadangan: kata tersimpan paling lemah, lalu daftar tetap), dengan arti singkat bahasa Indonesia. Membuka buku dari Rak bacaan menampilkan judul dan penulis aslinya walau Gutendex mati (tautan rak membawa keduanya, header teks Project Gutenberg jadi cadangan).

**Pinjam**: di Baca > Internet Archive ada segmen "Pinjam" berisi buku modern yang ditandai OpenLibrary bisa dipinjam. Tombolnya membuka buku di archive.org pada tab baru; butuh akun archive.org, buku dibaca di situs mereka, dan buku pinjaman tidak pernah dibuka di pembaca aplikasi.

## Versi 0.3.0: buku cerita, rak belajar, dan kaitan CEFR

Beranda memakai kertas hangat, pita bergelombang, sapaan Kala singkat, satu bab berikutnya sebagai fokus, dan jalur belajar berliku. Review kata tetap tersedia. Peta Belajar menampilkan rak level Kursus Dasar dan tahap Modul Belajar; daftar lengkap tetap dapat dibuka. Buku dapat dipilih dengan Tab, Enter, atau Spasi. Tema terang dan gelap mendukung reduced-motion, dan area membaca bebas tekstur.

Kaitan CEFR dibedakan menjadi capaian, prasyarat, dan tidak berlaku untuk pelajaran bahasa Indonesia. Tautan deskriptor menuju halaman PDF resmi CV 2020. Level kursus A0/A1/A2 tetap dipakai; rujukan unit disimpan terpisah pada `cefr_ref_level`. Isi pelajaran, tujuan, ringkasan, tugas, dan sumber tidak diubah.

Baca dan Kata ikut ditata ulang. **Baca** (`/baca`) adalah pencarian buku (OpenLibrary, Gutendex, Internet Archive) dengan "Rak bacaan" berisi buku yang sedang kamu baca. **Kata** (`/kata`) menjadi hub dengan empat tab berbasis URL: **Kata** (review, tersimpan, Kosakata Inti, kamus, idiom, glosarium, dan daftar ringkas alat kata), **Vocab Lab**, **Grammar** (Dasar A1 sampai A2, Intermediate B1 sampai B2, Pro C1 sampai C2 dari `grammar_topics.cefr_level`; kelompok kosong disembunyikan), dan **Teks** (Library teks berjenjang, "Buat & Tambah Teks", dan OCR Lens). Rute lama `/library`, `/gutenberg`, `/english-lab/grammar`, dan `/english-lab/flashcard` tetap hidup dan mengalihkan ke lokasi baru; menu, sidebar, dan Ctrl+K menunjuk ke lokasi baru. Tabel idiom kosong di produksi, jadi kartu Idiom berkata jujur, bukan mengarang isi.

**Vocab Lab** (`/kata/lab`) adalah latihan 10 kata, sekitar lima menit, tanpa AI, poin, streak, atau konfeti. Tujuh formatnya: Kartu, Pilihan ganda, Pasangkan, Ketik kata, Isi kalimat, Dikte (suara peramban), dan Terjemahkan (kalimat pendek, dinilai longgar dengan menormalkan huruf dan tanda baca). Kata berasal dari kata tersimpan (jatuh tempo dulu, lalu yang paling lemah; kekurangan diisi dari Kosakata Inti dengan keterangan) atau dari Kosakata Inti sesuai levelmu. Format dipilih per kata menurut seberapa kuat kamu mengingatnya, dan pengecoh diambil dari `core_words` yang sekelas kata dan selevel. Hasil memperbarui jadwal ulang kata tersimpan lewat **fungsi SM-2 yang sama dengan Review** (`lib/srs-review.ts`); kata inti baru masuk jadwal bila kamu memilih "Simpan ke Kata". Tidak butuh migrasi. Halaman Flashcard SRS lama mengalihkan ke Vocab Lab.

Migrasi `0029_cefr_mapping.sql` dan seed 150 pelajaran, 12 unit, serta 94 deskriptor **belum dipasang ke produksi**. Koordinator memasangnya setelah review. Tanpa kolom baru aplikasi tetap berjalan dan blok CEFR tidak tampil. `node scripts/apply-cefr-mapping.mts` hanya dry-run; penulisan memerlukan `--apply --confirm-host <host-tujuan>` dan kredensial lingkungan. Jangan memasukkan kredensial ke repo. Bukti dan batas pengujian ada di [laporan A2](docs/v6/A2-REPORT.md).

  *Versi bahasa Inggris: [README.md](README.md)*

  **Platform E-Learning Bahasa Inggris Komprehensif Melalui Mahakarya Sastra Klasik**
  
  [![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js&logoColor=white)](https://nextjs.org/)
  [![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
  [![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-336791?logo=postgresql&logoColor=white)](https://postgresql.org/)
  
  [**Kunjungi Website (Live Demo)**](https://www.literarylanguagelab.my.id)
</div>

---

## Tentang Proyek Ini

Literary Language Lab adalah aplikasi e-learning komprehensif yang dirancang khusus untuk membantu pengguna mempelajari, memahami, dan menguasai bahasa Inggris dengan membedah literatur sastra klasik. 

Alih-alih menggunakan kurikulum buku teks biasa, platform ini menggunakan pendekatan Immersive Reading dan AI-Powered Analysis. Pengguna dapat membaca puluhan ribu buku gratis, membedah setiap kata menggunakan kecerdasan buatan, mengumpulkan kosa kata dalam Vocabulary Bank, dan menghafalnya secara permanen dengan sistem Spaced Repetition.

---

## Fitur Utama

### 1. Public Domain Books & Text Library
- Terintegrasi langsung dengan perpustakaan domain publik untuk akses instan ke 70.000+ buku sastra klasik secara gratis.
- Tiga sumber pencarian (tab bergaris bawah) di halaman Buku klasik, dengan punggung buku sebagai cadangan bila sampul gagal dimuat: **OpenLibrary**, **Gutendex**, dan **Internet Archive** (v6). Internet Archive hanya menampilkan buku berbahasa Inggris yang aman hak cipta (koleksi Gutenberg atau berstatus bebas hak cipta, tanpa koleksi pinjaman), memilih berkas teks yang bersih lebih dulu, dan membersihkan teks hasil pindaian (OCR; baris pindaian digabung menjadi paragraf biasa, spasi sebelum tanda baca dirapikan, puisi asli di teks bersih tetap bait) dengan pemberitahuan "Teks hasil pindaian, mungkin ada salah ketik."
- Memiliki sistem fallback pencarian agar ketersediaan buku selalu terjamin.
- Fitur membaca luring (offline) untuk teks yang sudah pernah dibuka.
- Mendukung pemindaian teks dari buku fisik menggunakan teknologi OCR (mengubah foto halaman buku fisik menjadi teks digital).

### 2. LingoWise AI (8 Mode Bedah Sastra)
Asisten cerdas yang dapat membedah teks bahasa Inggris apa pun menggunakan 8 lensa analisis:
- **Dialect Diver**: Menganalisis dialek, aksen, atau slang kuno.
- **Tone & Grammar**: Membedah struktur tata bahasa dan level CEFR.
- **Vibe Translator**: Menerjemahkan nuansa emosional tanpa menghilangkan makna aslinya.
- **Mood Transformer**: Menggubah suasana hati teks.
- **Diction Lab**: Membedah alasan di balik pemilihan kosa kata oleh penulis.
- **Era Translator**: Menerjemahkan bahasa kuno menjadi bahasa modern atau sebaliknya.
- **Sentence Architect**: Analisis struktur sintaksis kalimat yang rumit.
- **Rhetorical Spotter**: Mendeteksi gaya bahasa (majas, metafora, ironi).

### 3. Alat Interaktif & Permainan Edukasi
- **Reading Companion Pop-up**: Diskusikan teks apa pun secara seketika dengan asisten kecerdasan buatan melalui panel interaktif yang melayang saat membaca.
- **In-Reader Sentence Analysis**: Blok kalimat apa pun saat membaca buku di Desktop, atau gunakan **Magic Wand (Inspect Mode)** di versi Mobile untuk memunculkan popup ✨ Analisis. Ini akan langsung membedah Terjemahan, Tata Bahasa (dengan anatomi visual), serta mendeteksi Idiom & Kiasan tanpa perlu repot melakukan seleksi teks (hover) di layar sentuh.
- **Graded Reader Mode (Simplify B1)**: Fitur yang mampu menulis ulang (menyederhanakan) teks sastra kuno menjadi bahasa Inggris modern tingkat menengah yang mudah dipahami pemula.
- **Pictionary Mode**: Menerjemahkan kata atau frasa sulit menjadi ikon/emoji visual.
- **Text-to-Speech (Read Aloud)**: Dengarkan pengucapan kalimat/paragraf menggunakan fitur pembaca otomatis untuk melatih *listening*.
- **Syntax Highlighting (Training Wheels)**: Mewarnai setiap kata dalam paragraf berdasarkan perannya (Subjek, Verba, Objek) untuk memudahkan pemula membedah struktur kalimat.
- **Comprehension Quizzes & Listening Challenge**: Kuis pemahaman dinamis dan tes lisan interaktif (STT/TTS) yang muncul secara otomatis setiap kali Anda selesai membaca satu bab.
- **Alter Ego Chat**: Berbincang langsung dengan agen virtual yang memerankan penulis legendaris.
- **Story Quiz**: Permainan kuis di mana sistem membuat cerita pendek fiksi dari daftar kosa kata yang sedang Anda pelajari.
- **Translation Workshop**: Layar terbelah (split-screen) untuk menerjemahkan teks dengan umpan balik otomatis dari kecerdasan buatan (Equivalence, Register, Back-Translation).
- **A-Z Browser & Lexicon Search**: Kamus lengkap dengan sinonim, rima kata, dan konteks budaya.
- **Paraphrase Challenge**: Uji kemampuan memparafrase kalimat tingkat tinggi.
- **Pronunciation Clinic**: Latih dan uji pelafalan bahasa Inggris Anda dengan penilaian skor cerdas berbasis teknologi *Voice-to-Text* (mendukung *Browser Native* dan model AI Whisper).
- **Writing Prompts (Input → Output Loop)**: Melengkapi siklus membaca dengan tantangan merangkum cerita menggunakan kosakata yang baru dipelajari, dievaluasi langsung oleh AI (Grammar, Vocab, Coherence).
- **All Toolkits Hub**: Etalase visual (*App Drawer*) interaktif yang menampung 30+ alat analisis AI mini, dilengkapi bilah pencarian pintar (*search bar*) dan filter berbasis kategori (Transformers, Extractors, Lexicon).

### 3a. Alur Belajar v6 (Peta Belajar, Kata, dan Kala)
Satu alur yang jelas untuk pemula, tanpa game, streak, poin, atau fitur terkunci.
- **Navigasi utama**: Beranda · Belajar · Baca · Kata · Menu (bilah bawah di HP, Sidebar di desktop). Komunitas dan ruang lama ada di Menu → Lainnya.
- **Peta Belajar (/belajar)**: satu peta dari Kursus Dasar (A0-A2, kode modul seperti `A1.3`) lalu tahap Modul Belajar (Fondasi, Transisi, Pendalaman, Lanjut, kode seperti `F.2`). Kartu ringkasan menampilkan "Modul N dari M", persen menuju level berikutnya, Selesai · Sekarang · Berikutnya, dan tombol **Lanjutkan**. Tidak ada yang dikunci; gerbang Tes Naik Level hanya informasi. Tiap modul menampilkan latihan pendukung.
- **Beranda pemula** (level A2 ke bawah atau tanpa level): satu kartu Langkah berikutnya, paling banyak dua kartu sekunder, sisanya di "Jelajahi lainnya". B1 ke atas melihat Beranda lama.
- **Onboarding** dengan tiga pilihan di layar pertama: Baru mulai dari nol, Sudah bisa sedikit (tes dulu), atau Sudah lancar (pilih level).
- **Halaman pelajaran**: perkiraan waktu baca, kotak "Kenapa ini penting?" (hanya bila ada datanya), istilah yang bisa disentuh (`{{istilah|penjelasan}}`), diagram bertahap (blok ```langkah), audio normal dan pelan untuk kalimat Inggris, tombol Salin, dan tautan Berikutnya.
- **Hub Kata (/kata)**: satu blok fokus untuk review (jumlah kata jatuh tempo dan tombol "Ulang N kata", atau catatan jujur bila belum ada), lalu daftar ringkas: Tersimpan, Kosakata Inti, Kamus, Idiom, dan Glosarium, serta alat kata. Vocab Lab, Grammar, dan Teks adalah tab pada hub yang sama.
- **Cari di materi**: Ctrl+K punya mode untuk mencari judul dan isi unit dan pelajaran.
- **Maskot Kala** (SVG manual di `public/illustrations/`, animasi mati saat *reduced motion*) dan **tutorial awal 5 langkah**, tersimpan per akun dan bisa diulang dari Pusat Bantuan.

### 3b. Ruang Belajar, Kursus, Modul, dan Latihan Terarah
- **Ruang belajar**: fitur dikelompokkan menurut tujuan, yaitu Ruang I (belajar dasar), Ruang II (baca sastra), Ruang III (terjemah), ditambah Koleksi dan Komunitas. Semua fitur tetap ada; ruang hanya mempermudah menemukannya.
- **Kursus Dasar**: unit bertema level A0-A2 dengan langkah berurutan; unit berikutnya disarankan, tidak dikunci.
- **Modul Belajar**: pelajaran lengkap per mata pelajaran (penjelasan, contoh, latihan, rangkuman, tugas) sebagai pendamping belajar mandiri. Konten ditulis sebagai draf dan hanya tampil setelah ditinjau dan diterbitkan admin.
- **Latihan Skimming & Scanning**: melatih menangkap gambaran umum dan mencari informasi tertentu, dengan timer opsional.
- **Latihan penutur Indonesia**: Kesalahan Umum, Pasangan Bunyi, dan Frasa Harian.
- **Grammar**: topik A1-B1 ditambah topik lanjutan bertema sastra B2-C1 (inversi, subjunctive, klausa partisipel).
- **Translation Workspace**: proyek terjemahan per segmen dengan anotasi teknik, saran penyuntingan bahasa Indonesia dari AI (AI hanya mengusulkan; teks berubah setelah Anda menekan Terapkan), dan ringkasan statistik proyek beserta rumus dan data yang dikecualikan.

### 3c. Pencarian Fitur
- Tekan **Ctrl+K** (Cmd+K di Mac) atau **/** di halaman mana pun untuk membuka menu pencarian, lalu ketik kata seperti "kamus", "skimming", atau "terjemahan". Panah atas/bawah memilih, Enter membuka, Esc menutup.
- Tombol **Cari** juga ada di sidebar dan bilah atas; di HP gunakan kotak pencarian di halaman Menu.
- Indeks pencarian dibangun otomatis dari susunan menu dan ruang (`lib/feature-search.ts`), sehingga fitur baru yang didaftarkan di menu ikut tercari. Kursus dan Modul Belajar disembunyikan dari hasil sampai fiturnya dibuka.

### 4. Bantuan & Panduan Otomatis (Settings)
- **Pusat Bantuan (/help)**: pertanyaan umum yang bisa dicari, panduan fitur, dan chat dengan Liter AI.
- **Liter AI di Bantuan**: asisten yang menjawab cara memakai aplikasi. Daftar halamannya dibuat otomatis dari menu, jadi tautan yang diberikan selalu mengarah ke halaman yang ada. Model AI diatur admin lewat Routing Fitur.
- **Notifikasi dan konfirmasi** memakai SweetAlert2: hasil aksi tampil sebagai toast, tindakan berisiko meminta konfirmasi lewat dialog.
- Semua pengaturan preferensi bacaan, tampilan antarmuka (termasuk micro-animations), dan akses bantuan sudah disinkronisasi secara **otomatis**.
- UI/UX responsif yang dapat menyesuaikan diri sesuai ukuran layar (penggunaan Bottom Navigation Bar otomatis di *mobile*).

### 5. Liter AI (Reading Companion & Asisten Otomatis)
- Asisten Liter AI bekerja sepenuhnya secara **otomatis** di setiap halaman bacaan. 
- Mampu memberikan penjelasan kontekstual (Pop-up Companion) tanpa perlu menyalin teks secara manual.
- Evaluasi penulisan dan analisis tata bahasa dilakukan seketika (otomatis) di latar belakang.

### 6. Jalur Belajar
- Sistem merekomendasikan bacaan dan latihan berdasarkan tes penempatan (Placement Test) dan level CEFR per keterampilan Anda.

### 7. Vocabulary Bank, Lexicon & Spaced Repetition
- Simpan kosa kata apa pun yang Anda temui saat membaca buku.
- **Idiom Library & Glossary Builder**: Direktori khusus penyimpan daftar idiom bahasa Inggris beserta terjemahan kontekstualnya, serta alat pembangun glosarium kustom per buku bacaan.
- **Cultural Context Library**: Ensiklopedia tempat pengguna dapat mengelola referensi sejarah dan mitologi klasik yang dapat dilacak secara otomatis di dalam teks bacaan.
- **Interactive Flashcards & SRS Unification**: Sistem kartu *flashcard* 3D terpadu menggunakan algoritma Spaced Repetition SM-2 untuk menguji ingatan Anda atas kosa kata yang dikumpulkan. Terintegrasi langsung dengan 4 mode belajar: Standard, Context, Dictation, dan Listening. Dilengkapi algoritma **Personalized Error-Based Priority** yang otomatis menyesuaikan interval kata yang sering salah digunakan pada sesi *grammar/writing*.
- **Contextual Review Mode**: Mengingat kata dengan lebih baik melalui mode flashcard yang menampilkan kembali paragraf sastra utuh (lengkap dengan fitur Deep Link "Re-read Chapter") secara real-time.
- **Pre-Reading Vocabulary Preview**: Tampilkan dan pelajari 8-12 kata kunci krusial (skema kosakata) sebelum membaca teks sastra untuk memudahkan pemahaman bacaan Anda (dapat diaktifkan/nonaktifkan dari pengaturan).
- **Spaced Repetition Algorithm**: Sistem pengulangan cerdas yang akan mengingatkan Anda untuk mengulang (review) suatu kata tepat sebelum Anda hampir melupakannya.
- Pantau statistik dan grafik pertumbuhan penguasaan kosa kata.

### 5. Komunitas, Forum & Jejaring
- **Reading Clubs**: Bentuk atau gabung klub baca untuk berdiskusi per bab.
- **Level CEFR per keterampilan**: Level Anda dihitung dari bukti belajar nyata (latihan, tes, penulisan) dan dinaikkan lewat Tes Naik Level. Tidak ada poin, peringkat, atau streak.
- **Community Annotations**: Berbagi catatan untuk kutipan sulit dan beri dukungan pada catatan yang membantu.
- **Jejaring Pembaca & Pesan Langsung**: Temukan pembaca lain, ikuti (follow) profil mereka, dan bertukar pikiran secara pribadi melalui fitur Direct Messaging.
- **Role System & User Management**: Sistem hak akses berjenjang (*User, Curator, Moderator, Admin*). Admin memiliki panel kontrol khusus untuk mengangkat staf komunitas secara aman.

### 6. Analitik Pembelajaran Lanjut & Pengaturan Privasi
- **Waktu Membaca (Time Spent)**: Lacak secara otomatis durasi Anda mempelajari teks (sistem mendeteksi saat Anda aktif membaca).
- **Deteksi Area Lemah (Weak Area)**: Monitor berapa banyak kosa kata yang masih belum Anda kuasai dengan baik.
- **Ekspor Data Menyeluruh**: Unduh seluruh daftar Vocabulary Bank, Riwayat Bacaan, dan Hasil Terjemahan (Translation Submissions) Anda ke dalam format CSV.
- **Manajemen Privasi & Hapus Akun**: Kontrol penuh atas data Anda melalui menu Pengaturan Privasi, termasuk kemampuan untuk menghapus akun secara permanen.
- **Developer Mode**: Fitur tersembunyi khusus Administrator untuk mengakses alat bantu *debugging*.

### 11. Dashboard & Profil
- **Dashboard (/dashboard):** statistik (teks selesai, review mingguan, total kosa kata), grafik pertumbuhan, dan saran langkah berikutnya.
- **Profile (/profile):** avatar, level CEFR per keterampilan, jumlah kosakata, portofolio publik

### 7. English Lab (General English Learning)
Fitur pembelajaran bahasa Inggris umum yang dirancang bagi mereka yang ingin berlatih bahasa Inggris sehari-hari tanpa harus selalu membaca sastra berat.
- **Everyday Grammar Clinic**: Tempelkan teks apa pun (email, obrolan santai, tugas) dan AI akan menganalisis kesalahan tata bahasa Anda dengan skor 0-100 dan penjelasan bahasa Indonesia yang mudah dimengerti. Mendukung input suara (Voice Dictation).
- **Writing Challenge (setelah membaca)**: Tantangan menulis ringkas dengan kosakata dari bacaan, dilengkapi evaluasi AI (skor, pujian kosakata, dan perbaikan grammar).
- **Interactive Flashcards (SRS)**: Belajar menghafal kosakata yang Anda kumpulkan dari bacaan menggunakan tiga mode kuis interaktif (Tebak Arti, Tebak Kata, dan Dikte) yang ditenagai oleh algoritma Spaced Repetition (Leitner Box).
- **Dialogue Simulator**: Berlatih berbicara langsung dengan AI dalam 8 skenario dunia nyata (seperti wawancara kerja, memesan kopi, check-in bandara, dsb). Menyediakan skor kelancaran, grammar, dan saran peningkatan kosa kata di akhir percakapan.
- **Listening Comprehension Test**: Menguji kemampuan pendengaran dengan mode kuis pilihan ganda dan dikte (mengetik teks dari audio). Anda bisa mengatur level kesulitan (CEFR A1-B2) atau bahkan mengunggah file audio manual Anda sendiri.
- **Modern Slang Decoder**: Membantu memecahkan dan menerjemahkan kalimat gaul, singkatan internet, atau referensi budaya pop (Gen Z lingo) ke dalam bahasa Indonesia sehari-hari, lengkap dengan tingkat formalitas dan contoh penggunaannya.

### 10. Placement Test & Tes Naik Level
- **Placement Test**: Tes adaptif singkat untuk mengukur kemampuan bahasa Inggris (Reading, Listening, Grammar, Vocabulary) dan mendapatkan rekomendasi level CEFR secara otomatis.
- **Tes Naik Level**: Tes singkat yang dinilai di server untuk menaikkan level CEFR per keterampilan, tanpa poin atau peringkat.

---

## Tech Stack & Arsitektur

Platform ini dibangun di atas infrastruktur modern dengan prinsip Server-Side Rendering (SSR) dan Edge Computing.

### Frontend & UI
- **Framework**: Next.js (App Router, React Server Components)
- **Library**: React 
- **Bahasa**: TypeScript
- **Styling**: Tailwind CSS, Next-themes (Dark/Light mode)
- **Visualisasi**: Recharts (Grafik)
- **PWA**: Dukungan penuh Progressive Web App (Instalable, Offline mode)

### Backend & Database
- **Database**: PostgreSQL
  - Autentikasi: Email/Password & OAuth
  - Keamanan: Row Level Security (RLS) diimplementasikan secara ketat
- **AI Engine**: Terintegrasi dengan model Large Language Model (LLM) untuk analisis teks tingkat lanjut.

---

## Instalasi & Menjalankan Lokal

Pastikan Anda memiliki Node.js terinstal di sistem Anda.

1. **Clone repository ini**
   ```bash
   git clone https://github.com/username/literary-language-lab.git
   cd literary-language-lab
   ```

2. **Install dependensi**
   ```bash
   npm install
   ```

3. **Atur Environment Variables**
   Buat file `.env.local` di root directory dan isi dengan kredensial sistem yang dibutuhkan:
   ```env
   DATABASE_URL=your_database_connection_url
   DATABASE_ANON_KEY=your_database_anon_key
   DATABASE_SERVICE_ROLE_KEY=your_database_service_role_key
   AI_API_KEY=your_ai_api_key
   ```

4. **Siapkan Database**
   - Buat dan hubungkan basis data (database) proyek Anda.
   - bangun tabel, relasi, fungsi sistem, dan kebijakan keamanan.

5. **Jalankan Server Development**
   ```bash
   npm run dev
   ```
   Aplikasi akan berjalan di `http://localhost:3000`.

6. **Verifikasi perubahan** (sebelum commit)
   ```bash
   npx tsc --noEmit
   npm test   # Node 22.18+ / 24 / 26; berkas uji TypeScript dijalankan satu per satu
   ```

---

## MCP Admin

Endpoint: `POST /api/mcp` (Streamable HTTP, JSON-RPC 2.0; `GET` dijawab 405). Buat token di **Admin > MCP**, lalu:

```bash
# Claude Code
claude mcp add --transport http lll-admin https://HOST-ANDA/api/mcp --header "Authorization: Bearer lllmcp_TOKEN_ANDA"
```

```toml
# Codex: ~/.codex/config.toml (set dulu LLL_MCP_TOKEN)
[mcp_servers.lll-admin]
url = "https://HOST-ANDA/api/mcp"
bearer_token_env_var = "LLL_MCP_TOKEN"
```

Claude Desktop tersambung lewat jembatan `mcp-remote`; JSON lengkapnya ada di halaman. Butuh `SUPABASE_SERVICE_ROLE_KEY` di server dan migrasi `0033_admin_mcp.sql`. Daftar alat sama dengan bagian MCP di README.md.

## Keamanan & Performa

- **Keamanan Tingkat Baris (Row Level Security)**: Setiap data pribadi dilindungi secara ketat di tingkat basis data. Pengguna tidak mungkin bisa membaca atau memodifikasi data milik pengguna lain.
- **Validasi Sisi Server**: Validasi dan mutasi data dilakukan di server untuk mencegah tereksposnya logika sensitif ke publik.
- **Optimasi Caching**: Dokumen teks mentah berukuran besar diproses dan di-cache secara efisien untuk mencegah masalah beban kinerja pada peramban (browser) pengguna.
- **Desain Basis Data Idempoten**: Skema dirancang agar aman untuk dijalankan berulang kali untuk keperluan pembaruan sistem tanpa merusak data.

---

## Motivasi

Banyak pelajar bahasa Inggris yang merasa stagnan di tingkat menengah (intermediate plateau). Metode menghafal buku tata bahasa atau kosa kata acak sering kali membosankan dan kurang memberikan pemahaman kultural dan kontekstual.

Sastra klasik menawarkan kosa kata tingkat lanjut, gaya bahasa (majas), dan kedalaman emosi yang luar biasa. Melalui bantuan kecerdasan buatan, Literary Language Lab menghilangkan dinding pembatas berupa "teks kuno yang sulit dimengerti" dengan memberikan penjelasan, parafrase, dan konteks yang ramah di otak kapan pun pengguna membutuhkannya.

---

<div align="center">
  <b>Dibangun untuk Komunitas Sastra dan Pelajar Bahasa Inggris.</b>
  <br />
  <br />
  <a href="https://www.literarylanguagelab.my.id">Coba Aplikasi Sekarang</a>
</div>
