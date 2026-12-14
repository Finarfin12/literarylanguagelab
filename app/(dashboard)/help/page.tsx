"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Loader2, Bot, User, MessageCircle, BookOpen, Sparkles, BrainCircuit, GraduationCap, Globe, Gamepad2, HelpCircle, ArrowRight, X, MessageSquare } from "lucide-react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { openFeatureSearch } from "@/components/FeatureSearch";
import { normalizeQuery } from "@/lib/feature-search";
import { resetReaderHints } from "@/lib/onboarding/reader-hints";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

function FaqAnswer({ text }: { text: string }) {
  const menuMap: Record<string, { label: string; href: string }> = {
    "/vocabulary": { label: "Kata tersimpan", href: "/vocabulary" },
    "/kata": { label: "Kata", href: "/kata" },
    "/menu": { label: "Menu", href: "/menu" },
    "/belajar": { label: "Peta Belajar", href: "/belajar" },
    "/review": { label: "Spaced Repetition", href: "/review" },
    "/baca": { label: "Baca Buku", href: "/baca" },
    "/translation-workshop": { label: "Translation Workshop", href: "/translation-workshop" },
    "/lingowise": { label: "Tanya Kala", href: "/lingowise" },
    "/tools/alter-ego": { label: "Alter Ego Chat", href: "/tools/alter-ego" },
    "/clubs": { label: "Reading Clubs", href: "/clubs" },
    "/library/add/ocr": { label: "OCR Lens", href: "/library/add/ocr" },
    "/tools/story-quiz": { label: "Story Quiz", href: "/tools/story-quiz" },
    "/settings": { label: "Pengaturan", href: "/settings" },
    "/forum": { label: "Forum & Community", href: "/forum" },
    "/english-lab/grammar-clinic": { label: "Grammar Clinic", href: "/english-lab/grammar-clinic" },
    "/kata/lab": { label: "Vocab Lab", href: "/kata/lab" },
    "/english-lab/dialogue-simulator": { label: "Dialogue Simulator", href: "/english-lab/dialogue-simulator" },
    "/english-lab/listening-test": { label: "Listening Test", href: "/english-lab/listening-test" },
    "/english-lab/slang-decoder": { label: "Slang Decoder", href: "/english-lab/slang-decoder" },
  };

  const parts = text.split(/(\/[a-z/\-]+)/g);
  return (
    <>
      {parts.map((part, i) => {
        const match = menuMap[part];
        if (match) {
          return <Link key={i} href={match.href} className="text-brand-ink underline hover:no-underline font-medium">{match.label}</Link>;
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

const FAQ_ITEMS = [
  { q: "Bagaimana memakai latihan bertahap di Modul Belajar?", a: "Pada pelajaran dengan konfigurasi latihan aktif, tekan Mulai latihan untuk memulai atau melanjutkan sesi. Baca lengkap tetap memuat seluruh materi dan sumber. Jawaban pertama tersimpan di server; Lihat penjelasan dihitung sebagai latihan berbantuan. Coba lagi tidak mengubah hasil pertama. Latihan tidak otomatis mengubah CEFR, jadwal Review, atau penyelesaian pelajaran; gunakan tombol penyelesaian lama secara terpisah. Jika konfigurasi latihan tidak tersedia, bacaan lengkap tetap dapat dipakai. Alur inti tidak memerlukan AI berbayar." },
  { q: "Bagaimana membuka bentuk kata, fungsi, dan tree?", a: "Pilih kata di bacaan lalu tekan Lihat bentuk kata dan fungsi; detail kalimat juga tersedia di analisis kalimat dan Sentence Architect. POS berarti kelas kata, NP/VP adalah kategori frasa, sedangkan subjek/objek merupakan fungsi dalam klausa. Buka tree dan outline untuk melihat susunannya. Bentuk irregular tidak dipenggal secara rekaan. Hasil generated belum menjamin analisis linguistik benar; alternatif tafsir tampil bila tersedia. Grammar Clinic memisahkan teks asli dan hasil koreksi, tanpa membuat nilai tambahan dari detail. Pelajaran relevan menyediakan contoh reviewed dan tautan ke latihan lama. Detail dibuka atas permintaan, maksimum satu kalimat 2000 karakter; terjemahan serta highlight lama tetap terpisah. Ketersediaan analisis mengikuti konfigurasi provider dan akses akun." },
  { q: "Bagaimana melihat keterangan ikon di HP?", a: "Tekan lama ikon selama sekitar setengah detik untuk membaca keterangannya tanpa menjalankan aksi. Ketuk biasa langsung menjalankan aksi. Di desktop, arahkan kursor atau fokuskan dengan Tab. Kosakata bab dan Simpan di kepala pembaca serta kontrol bacaan di HP mempunyai label terlihat. Panduan ikon tampil sekali selama 3 detik; ulangi lewat Ulangi panduan ikon di halaman ini, lalu buka buku. Tongkat Ajaib bisa digeser." },
  { q: "Bagaimana membuka arti kata di HP kalau seleksi tidak memunculkan panel?", a: "Ketuk sekali satu kata untuk membuka arti. Untuk frasa, tekan lama lalu atur seleksi 2–5 kata; panel terbuka setelah seleksi diam sekitar 0,4 detik. Menggulir tidak membuka panel. Jika Tongkat Ajaib aktif, ketukan dipakai untuk kalimat. Panel bisa dibesarkan, digulir, dan ditutup dengan tombol atau geser ke bawah. Bila perilaku berbeda di perangkatmu, sertakan nama browser dan langkahnya saat melapor." },
  { q: "Apa bedanya CEFR pelajaran, level kursus, dan tahap Modul?", a: "Rujukan CEFR pelajaran bisa berupa capaian atau prasyarat; pelajaran Indonesia dapat bertanda tidak berlaku. Tautan deskriptor menuju Companion Volume 2020. Kelompok Kursus Dasar A0–A2 berbeda dari rujukan CEFR unit. Tahap Modul bukan sertifikasi CEFR. Rujukan tampil bila pemetaan tersedia." },
  { q: "Apa yang tersedia di pelajaran baru?", a: "Pelajaran dapat menampilkan estimasi waktu baca, Kenapa ini penting, istilah yang bisa diketuk, diagram bertahap, audio normal/pelan, salin, dan tautan pelajaran berikutnya. Bagian yang belum memiliki konten tidak ditampilkan." },
  { q: "Apa isi empat tab Kata?", a: "Kata memuat review, kata tersimpan, Kosakata Inti, Kamus, Idiom, dan Glosarium. Vocab Lab untuk latihan 10 kata. Grammar mengelompokkan topik menurut level dan menyembunyikan kelompok kosong. Teks berisi bacaan berlevel, Buat & Tambah Teks, serta OCR Lens." },
  { q: "Bagaimana membaca Rapor level dan mengikuti Tes Naik Level?", a: "Profil menyatukan level, lima keterampilan, kemajuan, bukti, saran berikutnya, dan Tes Naik Level. Tes bisa diambil walau saran kesiapan belum lengkap; hanya masa jeda antar-tes yang membatasi, dengan tanggal tampil. Tes penempatan untuk memilih level awal berbeda dari Tes Naik Level. Lencana dan penghitung idiom lama tidak lagi ditampilkan." },
  { q: "Kenapa Kata hari ini sama saat dibuka?", a: "Kartu dan panel sengaja memakai satu sumber agar kata serta artinya sama. Pilihan mengutamakan kata inti sesuai level yang belum kamu simpan, lalu kata tersimpan yang lemah, lalu daftar cadangan." },
  { q: "Di mana Tanya Kala di HP?", a: "Di Beranda, kartu Tanya Kala ada langsung setelah langkah berikutnya. Ketuk Tulis pertanyaanmu… atau pilih contoh untuk mengisi draf; belum dikirim sampai kamu menekan Kirim. Di Kata, isi Kata atau frasa lalu ketuk Tanya untuk membawa konteks kata. Tanya Kala juga menjadi item pertama di Menu. Kunjungan biasa tidak membuka keyboard otomatis." },
  { q: "Mengapa contoh pertanyaan Tanya Kala berubah?", a: "Empat contoh dipilih dari 48 pertanyaan dalam enam kategori menurut levelmu ±1 tingkat; tanpa level memakai A2–B1. Set berganti saat halaman dibuka atau Contoh lain diketuk, tanpa timer. Maksimal dua contoh berasal dari kata tersimpan, kata jatuh tempo review, atau buku di rak akunmu sendiri. Contoh hanya mengisi draf; data tidak dikirim ke AI sebelum Kirim. Sapaan pagi, siang, atau malam mengikuti jam perangkat. Rentang CEFR contoh adalah perkiraan editorial." },
  { q: "Apakah percakapan Kala disimpan, dan apa bedanya dengan Liter AI?", a: "Riwayat Kala milik tiap akun bila penyimpanan chat sudah terpasang; jika belum, percakapan hanya bertahan di sesi. Kala mendukung konteks belajar, salin jawaban, serta berhenti menunggu. Berhenti menunggu tidak menjamin penyedia membatalkan proses. Liter AI di Pusat Bantuan menjelaskan penggunaan aplikasi, terpisah dari Tanya Kala dan pendamping baca." },
  { q: "Kenapa sampul buku berubah menjadi punggung buku atau teks pindaian salah?", a: "Sampul asli dipakai bila tersedia; jika gagal dimuat, punggung buku berjudul menggantikannya. Rak membawa judul dan penulis ke pembaca. Teks pindaian Internet Archive dirapikan menjadi paragraf, tetapi salah OCR masih mungkin ada. Puisi dari teks bersih tetap berbait." },
  { q: "Bagaimana admin mengatur penyedia AI dan model?", a: "Di panel admin, pilih preset atau endpoint penyedia, simpan kredensial, uji koneksi, lalu ambil atau sinkronkan model. Tinjau kemampuan dan harga yang terdeteksi karena sebagian dapat berupa perkiraan. Atur routing fitur dan model cadangan, lalu uji fitur. Model yang hilang dinonaktifkan. OCR membutuhkan model vision; OpenRouter dapat dihubungkan melalui OAuth." },
  { q: "Apa itu Admin MCP?", a: "Admin MCP di /admin/mcp menghubungkan klien AI ke alat admin melalui /api/mcp. Hanya admin yang bisa membuat token berkedaluwarsa dan mencabutnya. Token ditampilkan sekali dan wajib dirahasiakan. Pemanggilan alat dibatasi lajunya dan dicatat dalam audit; alat tidak membuka API key penyedia atau menghapus akun. Fitur memerlukan migrasi admin yang sesuai. Jangan tempel token ke chat bantuan." },

  { q: "Bagaimana cara menyimpan kosa kata baru?", a: "Buka Baca atau tab Teks di Kata, lalu ketuk atau klik satu kata di bacaan. Panel arti menyediakan 11 lensa dalam 4 kelompok (Makna, Bunyi, Asal & budaya, Struktur), suara, konteks, dan Simpan Kata yang menyimpan definisi ringkas. Kata tersimpan dapat dilatih lewat Review atau Vocab Lab." },
  { q: "Apakah yang dimaksud dengan Spaced Repetition?", a: "Ini adalah metode pengulangan memori menggunakan algoritma cerdas (SM-2). Kata yang hampir Anda lupakan akan lebih sering muncul untuk direview, sedangkan kata yang sudah Anda kuasai akan ditunda. Kunjungi menu Spaced Repetition untuk mengevaluasi ingatan Anda dengan memilih: Lupa Total, Hampir Lupa, Ingat Ragu, atau Sangat Mudah." },
  { q: "Bagaimana cara mencari dan membaca buku gratis?", a: "Buka Baca di /baca. Cari judul atau penulis melalui OpenLibrary, Gutendex, atau Internet Archive. Rak bacaan menyimpan buku yang sudah dibuka dan posisi bacanya. Buku domain publik dibaca di aplikasi; hasil Pinjam membuka situs Internet Archive. Teks yang sudah dibuka dapat tersedia offline, sedangkan AI tetap memerlukan internet." },
  { q: "Apakah aplikasi ini sepenuhnya gratis?", a: "Benar, 100% gratis! Anda bebas menikmati akses penuh ke 70.000+ buku, puluhan fitur AI, Spaced Repetition, forum diskusi, dan klub baca tanpa adanya biaya berlangganan." },
  { q: "Apa saja peran (Role) yang ada di komunitas?", a: "Terdapat 4 tingkatan peran: User/Scholar (pembaca biasa), Curator (berhak memverifikasi teks dan terjemahan), Moderator/Archivist (menjaga ketertiban forum), dan Admin/Librarian (memiliki kendali penuh termasuk User Management)." },
  { q: "Apa perbedaan antara OpenLibrary dan Gutendex?", a: "Baca menyediakan tiga sumber: OpenLibrary untuk pencarian katalog, Gutendex untuk katalog Project Gutenberg, serta Internet Archive untuk teks domain publik dan pintu Pinjam. Hasil setiap sumber dapat berbeda. Pinjam memakai akun archive.org dan dibaca di situs mereka, bukan pembaca aplikasi." },
  { q: "Bagaimana alur kerja di Translation Workshop?", a: "Di halaman Translation Workshop, Anda akan melihat layar terbelah: teks asli berbahasa Inggris di sebelah kiri, dan ruang mengetik terjemahan Anda di sebelah kanan. Setelah menerjemahkan, mintalah AI mengevaluasi hasilnya melalui mode General Feedback, Equivalence Checker, Register Matcher, atau Back-Translation." },
  { q: "Apa saja kemampuan 8 mode Tanya Kala?", a: "Tanya Kala di /lingowise kini membuka Ngobrol: percakapan sesuai level CEFR dan konteks yang kamu berikan. Tab Alat analisis tetap memuat delapan alat: Dialect Diver, Tone & Grammar, Vibe Translator, Mood Transformer, Diction Lab, Era Translator, Sentence Architect, dan Rhetorical Spotter. Ngobrol tidak menggantikan alat-alat tersebut." },
  { q: "Di mana saya bisa menemukan seluruh alat AI mini tambahan (seperti Tone Analyzer atau Paraphrase Challenge)?", a: "Buka Kotak alat atau Cari fitur. Kotak alat mengumpulkan alat analisis teks. Untuk seluruh kegiatan belajar, buka Menu atau Ruang: Ruang I Belajar Bahasa Inggris, Ruang II Membaca & Sastra, dan Ruang III Menerjemahkan. Kursus, Modul, Frasa Harian, dan tes tetap mempunyai pintu masing-masing." },
  { q: "Apa perbedaan Idiom Library, Glossary Builder, dan Cultural Context Library?", a: "Idiom menyediakan Daftar idiom kurasi dan Idiom milikku, dengan pencarian, filter level, arti, sumber kamus, dan Simpan ke Kata. Level idiom adalah perkiraan. Glosarium menyimpan istilah khusus, sedangkan Cultural Context Library mengelola referensi budaya. Koleksi yang belum berisi data ditampilkan kosong." },
  { q: "Apa fungsi dari fitur Alter Ego Chat?", a: "Ini adalah ruang interaktif di mana Anda dapat berdialog langsung dengan persona penulis legendaris seperti Shakespeare, Jane Austen, Edgar Allan Poe, atau Pramoedya Ananta Toer. AI akan merespons pertanyaan Anda menggunakan gaya bahasa dan sudut pandang khas penulis tersebut." },
  { q: "Bagaimana cara mengelola Reading Club?", a: "Buka menu Reading Clubs dan pilih 'Buat Klub Baru'. Masukkan nama dan deskripsi klub untuk menjadi pendiri (owner). Undang pengguna lain untuk bergabung, dan mulailah diskusi buku per bab melalui kolom obrolan (chat) yang terintegrasi." },
  { q: "Di mana saya bisa mengubah tema layar (Gelap/Terang)?", a: "Anda dapat mengatur pencahayaan layar dengan mengklik ikon matahari atau bulan di sudut kiri atas (dekat logo Literary Lab). Pengaturan tema Anda akan disimpan secara otomatis." },
  { q: "Dapatkah saya mengekspor data pembelajaran saya?", a: "Tentu! Melalui menu Pengaturan (Settings), Anda dapat mengunduh daftar kosa kata (Vocabulary Bank), Riwayat Bacaan (Reading History), maupun Hasil Terjemahan (Translation Submissions) ke dalam format CSV. File ini siap dibuka di Excel atau diimpor ke aplikasi flashcard seperti Anki." },
  { q: "Bagaimana cara kerja fitur OCR Lens?", a: "OCR Lens memungkinkan Anda memindai halaman buku fisik. Unggah foto halaman tersebut, dan AI akan mengekstrak teksnya. Hasil teks kemudian dapat langsung diimpor ke Text Library untuk Anda baca dan analisis lebih lanjut." },
  { q: "Apa yang membuat Story Quiz menarik?", a: "Story Quiz adalah permainan interaktif di mana AI menyusun sebuah cerita pendek (misteri, fiksi ilmiah, roman, dll.) menggunakan kosa kata yang sedang Anda pelajari di Vocabulary Bank. Di akhir cerita, Anda akan menjawab 5 pertanyaan untuk menguji pemahaman teks tersebut." },
  { q: "Bagaimana cara memulihkan kata sandi (reset password)?", a: "Jika Anda kesulitan masuk, silakan gunakan fitur 'Lupa Password' pada halaman login. Kami akan mengirimkan tautan pemulihan ke email Anda yang terdaftar." },
  { q: "Apakah saya bisa menghapus akun secara permanen?", a: "Ya. Jika Anda ingin menghapus akun beserta seluruh data Anda secara permanen, buka menu Pengaturan (Settings), masuk ke tab 'Privacy & Data', lalu klik 'Delete All My Data & Account'." },
  { q: "Bagaimana cara menganalisis kalimat panjang secara instan saat membaca?", a: "Cukup sorot atau blok kalimat yang ingin Anda pelajari saat membaca di Public Domain Books. Akan muncul menu popup kecil, klik ikon ✨ Analisis. Sebuah sidebar akan terbuka menampilkan Terjemahan, visualisasi pohon Tata Bahasa (Dependency Tree), penjelasan idiom, dan mode Simplify yang mengikuti level pilihan pembaca, meskipun Teks sesuai level sedang mati." },
  { q: "Bagaimana cara menggunakan Flashcard interaktif?", a: "Buka Kata lalu Vocab Lab di /kata/lab. Latihan singkat 10 kata menyediakan Kartu, Pilihan ganda, Pasangkan, Ketik kata, Isi kalimat, Dikte, dan Terjemahkan. Kata tersimpan yang jatuh tempo atau lemah didahulukan; kekurangan dapat diisi Kosakata Inti dengan pemberitahuan. Hasil kata tersimpan memperbarui jadwal Review yang sama. Kosakata Inti baru masuk jadwal jika kamu simpan. Halaman flashcard lama mengalihkan ke Vocab Lab." },
  { q: "Apakah ada fitur pembaca suara (Text-to-Speech)?", a: "Ya! Saat Anda membaca buku di Public Domain Books, Anda akan melihat ikon speaker (Volume) di sebelah kanan setiap paragraf. Klik ikon tersebut untuk mendengarkan teks dibacakan secara otomatis dengan suara natural." },
  { q: "Apa itu fitur Kuis Pemahaman (Comprehension Checkpoint)?", a: "Untuk memastikan Anda tidak sekadar membaca tanpa memahami, sistem akan memunculkan sebuah popup Kuis Pemahaman setiap kali Anda selesai membaca suatu bab. Kuis ini digenerate secara otomatis oleh AI berdasarkan isi bab yang baru saja Anda selesaikan." },
  { q: "Bagaimana cara menggunakan Teks sesuai level?", a: "Centang Teks sesuai level di pembaca. Pilih A1 · Pemula sampai C1 · Mahir dan tampilan ganti teks, bawah, atau layar belah. Level awal satu di bawah profil (minimal A1), tanpa profil A2; pilihan terakhir diingat per buku pada perangkat. Alur, nama, dan dialog dipertahankan tanpa meringkas. Lencana A1–B2 menunjukkan cakupan Kosakata Inti, sebagian kata di atas level, atau belum diperiksa; C1 memodernkan bahasa tanpa angka. Ini panduan editorial, bukan sertifikasi CEFR. Teks maksimal 2.000 karakter per permintaan." },
  { q: "Apa fungsi tombol kaca pembesar (🔍) di samping paragraf?", a: "Itu adalah fitur Bedah Sintaksis (Training Wheels). Jika diklik, AI akan mewarnai paragraf tersebut untuk memisahkan Subjek (Biru), Verba/Predikat (Merah), dan Objek (Kuning), sangat berguna bagi pemula untuk mengenali struktur kalimat." },
  { q: "Apa fungsi dari Pictionary Mode?", a: "Ketuk satu kata atau seleksi frasa 2–5 kata untuk membuka panel arti. Emoji kata muncul di samping judul panel sebagai bantuan visual. Di HP panel muncul dari bawah, dapat dibesarkan, dan isinya bisa digulir hingga Simpan Kata." },
  { q: "Apakah Literary Language Lab tersedia di ponsel?", a: "Sangat mendukung! Aplikasi ini berjalan sebagai Progressive Web App (PWA). Cukup buka melalui browser ponsel Anda, lalu pilih opsi 'Add to Home Screen'. Aplikasi akan muncul di layar utama Anda selayaknya aplikasi bawaan, lengkap dengan dukungan mode offline." },
  { q: "Apa saja topik diskusi yang tersedia di Forum?", a: "Forum komunitas terbagi menjadi 5 kategori: Literary Interpretation (diskusi makna sastra), Creative Writing & Translation (kepenulisan dan terjemahan), AI & Tech in Literature (teknologi dalam sastra), Games & Challenges (permainan kata), dan General Discussion (obrolan santai)." },
  { q: "Apa dampaknya jika saya tidak rutin melakukan Spaced Repetition?", a: "Kosa kata Anda tidak akan hilang dari Vocabulary Bank, namun tanpa pengulangan terstruktur, Anda berisiko melupakannya. Sistem SM-2 dirancang untuk memastikan Anda mereview kata tepat sebelum Anda lupa. Konsistensi dalam mereview adalah kunci utama menguasai bahasa baru." },
  { q: "Bagaimana cara menemukan pengguna lain?", a: "Gunakan menu Jejaring Pembaca (Community) untuk mencari, melihat profil, dan mengikuti (follow) pembaca lain. Anda juga dapat melihat level CEFR mereka." },
  { q: "Apakah ada fitur pesan antar pengguna?", a: "Ya! Melalui menu Pesan Langsung (Direct Messaging), Anda dapat mengirim pesan ke pengguna yang Anda ikuti atau yang mengikuti Anda secara real-time." },
  { q: "Apa itu fitur Waktu Membaca (Time Spent)?", a: "Sistem secara otomatis melacak durasi membaca kamu di Tanya Kala. Anda dapat melihat total waktu belajar Anda di halaman Archive & Insights (History)." },
  { q: "Bagaimana cara menguji pelafalan bahasa Inggris saya?", a: "Buka menu All Toolkits Hub dan cari Pronunciation Clinic. Ketik kalimat yang ingin dilatih, lalu rekam suara Anda. Sistem akan memberikan skor persentase kecocokan. Anda juga dapat mengatur mesin suara Anda (Browser Native atau Groq Whisper) di halaman /settings." },
  { q: "Apa itu fitur English Lab?", a: "English Lab adalah kumpulan fitur baru untuk melatih bahasa Inggris sehari-hari (General English) tanpa elemen sastra berat. Ini mencakup Grammar Clinic, Flashcard SRS interaktif, Dialogue Simulator, Listening Test, dan Modern Slang Decoder." },
  { q: "Bagaimana cara menggunakan Dialogue Simulator?", a: "Buka menu /english-lab/dialogue-simulator , pilih skenario (misalnya: wawancara kerja), lalu berbicaralah menggunakan mikrofon Anda. AI akan merespons secara lisan. Di akhir sesi, klik 'Akhiri & Feedback' untuk mendapatkan penilaian kelancaran dan tata bahasa Anda." },
  { q: "Bisakah saya mengunggah audio sendiri di Listening Test?", a: "Ya! Di halaman /english-lab/listening-test , Anda bisa menekan tombol 'Unggah Audio Manual' untuk mengunggah file MP3/WAV milik Anda sendiri dan melatih pendengaran di mode Dikte." },
  { q: "Apa yang diperbarui pada Kosakata Inti A1?", a: "Batch01?05 mencakup125 entri rank1-125. Batch06 menyiapkan25 kata rank126-150 dengan dua reviewer; EN number/high/talk diselaraskan. Own adjective,startnoun,interestverb,schoolgedung,lateakhirperiode; putted tidak diajarkan sebagai pastput. Setelah publikasi batch06, total ditinjau150 dari500 A1; bukan seluruh A1. Arti Indonesia dan contoh mengikuti satu sense pembelajaran. Per level menampilkan ID bila ada, definisi Inggris dan contoh; kata lain tetap memakai EN. Tambah10 menyalin ID atau fallback EN dan contoh, melewati kata milikmu tanpa menimpa arti atau jadwal Review. Angka tambahan menghitung kata yang benar-benar tersimpan. Satu makna dipilih untuk belajar, bukan seluruh makna kata atau bukti CEFR tervalidasi. Dukungan semua latihan untuk bentuk tak beraturan belum dijanjikan." },
  { q: "Apa itu Placement Test?", a: "Placement Test memberi saran titik awal belajar dari 10 soal adaptif; instrumen dan aturan level belum dikalibrasi, bukan sertifikasi CEFR. Kunci dan skor dinilai server, sesi bisa dilanjutkan selama satu jam, dan hasil saran tersimpan sekali tanpa mengubah profil, skill, evidence atau riwayat. Maksimal tiga sesi baru per hari. Saat halaman dibuka, tunggu pemeriksaan sesi selesai sebelum memilih tindakan. Hasil menampilkan level profil saat ini dan pilihan kosong. Pilih level lalu tekan Gunakan level pilihan untuk mengubah profil secara manual; galat penyimpanan tidak dianggap sukses. Hasil historis tidak diterapkan ulang." },
  { q: "Bagaimana cara melakukan pratinjau kosa kata sebelum membaca?", a: "Anda bisa mengaktifkan opsi 'Pre-Reading Vocab Preview' di menu Pengaturan (Settings). Setelah aktif, setiap kali Anda memilih buku di Text Library, sistem akan secara otomatis mengekstrak 8-12 kata kunci untuk Anda pelajari terlebih dahulu melalui mode flashcard temporer." },
  { q: "Bagaimana cara mencari fitur dengan cepat?", a: "Tekan Ctrl+K (atau Cmd+K di Mac), atau tekan tombol / di halaman mana pun, lalu ketik kata yang kamu cari, misalnya \"kamus\", \"skimming\", atau \"terjemahan\". Gunakan panah atas/bawah untuk memilih dan Enter untuk membuka. Tombol Cari juga ada di sidebar dan bilah atas. Di HP, buka halaman Menu lalu pakai kotak pencarian di bagian atas." },
  { q: "Apa itu Ruang belajar?", a: "Ruang I mengumpulkan belajar bahasa Inggris, Ruang II membaca dan sastra, dan Ruang III menerjemahkan. Kotak alat hanya sebagian alat analisis, bukan pengganti Ruang. Di desktop, ketiga Ruang dan Koleksi saya terlihat langsung di sidebar beserta jumlah alat. Tiap kelompok bisa dibuka atau ditutup, pilihannya diingat per perangkat, dan kelompok yang memuat halaman aktif otomatis terbuka. Di HP, buka Menu di /menu atau Cari fitur." },
  { q: "Apa itu Kursus Dasar dan Modul Belajar?", a: "Kursus Dasar adalah unit bertema level A0-A2 dengan langkah berurutan; unit berikutnya disarankan, tidak dikunci. Modul Belajar adalah pelajaran lengkap per mata pelajaran (penjelasan, contoh, latihan, rangkuman, tugas) sebagai pendamping belajar mandiri, bukan program resmi lembaga mana pun. Pada versi 0.5.35, registry Modul Belajar mencakup 150 pelajaran. Latihan bertahap aktif pada seluruh 150 pelajaran dalam 30 modul, dengan dua aktivitas sela dan satu praktik akhir per pelajaran. Baca lengkap tetap tersedia. Ketersediaan menu mengikuti akses akun." },
  { q: "Dari mana sumber modul?", a: "Materi Modul Belajar ditulis sendiri dan merujuk sumber pendidikan serta rujukan resmi, seperti Purdue OWL, British Council, Cambridge Dictionary, IPA, Badan Bahasa, dan EYD V. Audit sumber Bunyi Bahasa dan Bahasa Indonesia untuk Penerjemah memperbaiki bagian tertentu, bukan mengesahkan seluruh isi. Lencana \"Perlu dicek\" menandakan kesenjangan bukti atau cakupan; sumber berstatus OK hanya mendukung bagian yang dicatat. Contoh choose/shoes masih memerlukan verifikasi langsung pelafalan bentuk jamak." },
  { q: "Bisakah saya meminjam buku modern?", a: "Bisa, lewat Baca > Internet Archive > Pinjam. Daftarnya berasal dari OpenLibrary dan tombol Pinjam di Internet Archive membuka halaman bukunya di archive.org. Kamu butuh akun archive.org, dan buku dibaca di situs Internet Archive sehingga arti kata dan Tanya Kala tidak tersedia. Buku domain publik tetap dibaca langsung di aplikasi lewat Baca di sini." },
  { q: "Apa itu Latihan Skimming & Scanning?", a: "Di halaman Latihan Skimming & Scanning kamu berlatih dua kebiasaan membaca: skimming (menangkap gambaran umum) dan scanning (mencari informasi tertentu, seperti angka atau nama). Ada timer opsional untuk melihat kecepatanmu; teks tidak disembunyikan, dan hasilnya hanya untuk dirimu sendiri." },
  { q: "Bagaimana cara memakai Translation Workspace dengan benar?", a: "Buat proyek, tempel teks sumber, lalu terjemahkan per segmen. Di tiap segmen ada saran penyuntingan bahasa Indonesia dari AI (kalimat efektif, ejaan, pilihan kata): AI hanya mengusulkan, dan teksmu baru berubah setelah kamu menekan Terapkan (bisa diurungkan). Kartu Ringkasan statistik proyek menampilkan angka beserta rumus dan data yang dikecualikan, sebagai bahan tinjauan, bukan nilai resmi." },
  { q: "Apa saja latihan khusus penutur Indonesia?", a: "Kesalahan Umum membahas kekeliruan khas penutur Indonesia (kalimat salah, perbaikan, penjelasan, latihan). Pasangan Bunyi melatih dengar dan ucap kata yang bunyinya mirip, seperti ship dan sheep. Frasa Harian berisi kalimat siap pakai per situasi, dengan audio dan arti kata per kata." },
  { q: "Apakah Grammar hanya sampai level pemula?", a: "Tidak. Selain topik dasar A1-B1, ada topik lanjutan bertema sastra di level B2-C1: inversi untuk penekanan, subjunctive, dan klausa partisipel. Latihannya ditinjau admin sebelum diterbitkan, jadi topik atau soal baru bisa muncul bertahap." },
  { q: "Apa itu Peta Belajar, dan bagaimana mengulang tutorial awal?", a: "Peta Belajar (/belajar) adalah satu jalur belajar: modul bernomor dari A0 di Kursus Dasar, lalu tahap Modul Belajar. Kamu selalu melihat posisimu (Modul N dari M), persen menuju level berikutnya, dan tombol Lanjutkan. Tidak ada yang dikunci. Tutorial awal bersama Kala (5 langkah) muncul sekali setelah onboarding; ulangi kapan saja lewat tombol 'Ulangi tutorial awal' di halaman ini. Di Ctrl+K ada mode 'Cari di materi' untuk mencari judul dan isi pelajaran." },
  { q: "Kenapa ada pesan kecil yang muncul di pojok layar?", a: "Itu pemberitahuan singkat (toast) untuk hasil aksi, misalnya 'Tersimpan' atau pesan galat. Pesan hilang sendiri; galat bertahan sedikit lebih lama. Konfirmasi tindakan berisiko seperti menghapus memakai kotak dialog yang meminta persetujuanmu dulu." },
];

const SAMPLE_QUESTIONS = [
  "Bagaimana cara mencari fitur dengan cepat?",
  "Apa bedanya Kursus Dasar dan Modul Belajar?",
  "Bagaimana cara menggunakan fitur Translation Workshop?",
  "Apa saja kemampuan Tanya Kala?",
  "Bagaimana prosedur bergabung dengan Reading Club?",
  "Apakah daftar kosa kata bisa diekspor ke aplikasi Anki?",
  "Bagaimana cara mengaktifkan tema gelap (Dark Mode)?",
];

function LiterAIChat({ onClose }: { onClose: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;
    const userMsg: ChatMessage = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/liter-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...messages, userMsg] }),
      });
      if (!res.ok) throw new Error("Gagal");
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: "Maaf, Liter AI sedang tidak tersedia. Silakan coba lagi sebentar." }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/40 z-40 md:hidden" onClick={onClose} />

      {/* Chat panel */}
      <div className="fixed inset-0 z-50 md:bottom-24 md:right-8 md:w-[450px] md:h-[600px] md:top-auto md:left-auto flex flex-col bg-card md:rounded-card md:shadow-2xl md:border md:border-border overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-border shrink-0 flex items-center justify-between bg-card/90 ">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-brand-tint rounded-control">
              <Bot className="w-5 h-5 text-brand-ink" />
            </div>
            <div>
              <h3 className="font-bold text-foreground text-sm">Liter AI</h3>
              <p className="text-xs text-muted-foreground">Asisten Literary Language Lab</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-muted rounded-control transition-colors">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Messages */}
        <div ref={chatRef} className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="text-center py-6">
              <div className="inline-flex p-4 bg-brand-tint rounded-full mb-4">
                <Bot className="w-8 h-8 text-brand-ink" />
              </div>
              <h3 className="text-base font-bold text-foreground mb-2">Halo! Saya Liter AI 👋</h3>
              <p className="text-xs text-muted-foreground mb-4">Tanyakan apa saja tentang Literary Language Lab.</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {SAMPLE_QUESTIONS.map((q) => (
                  <button key={q} onClick={() => sendMessage(q)} className="px-3 py-1.5 bg-muted border border-border rounded-full text-xs text-muted-foreground hover:text-foreground hover:border-brand/50 transition-colors text-left">
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-2 items-start ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
              <div className={`p-1.5 rounded-lg shrink-0 ${msg.role === "assistant" ? "bg-brand-tint" : "bg-muted"}`}>
                {msg.role === "assistant" ? <Bot className="w-3.5 h-3.5 text-brand-ink" /> : <User className="w-3.5 h-3.5 text-muted-foreground" />}
              </div>
              <div className={`rounded-card px-4 py-3 max-w-[85%] text-sm leading-relaxed overflow-x-auto ${msg.role === "assistant" ? "bg-muted text-foreground prose-p:my-1 prose-strong:text-brand-ink prose-strong:font-bold prose-ul:pl-4 prose-ul:list-disc prose-ol:pl-4 prose-ol:list-decimal" : "bg-brand-solid text-on-brand"}`}>
                {msg.role === "assistant" ? (
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                ) : (
                  msg.content
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-2 items-start">
              <div className="p-1.5 rounded-lg bg-brand-tint shrink-0"><Bot className="w-3.5 h-3.5 text-brand-ink" /></div>
              <div className="bg-muted rounded-card px-4 py-3"><Loader2 className="w-4 h-4 animate-spin text-brand-ink" /></div>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="p-3 border-t border-border shrink-0">
          <div className="flex gap-2">
            <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder="Tanyakan sesuatu..." className="flex-1 bg-background border border-border rounded-control px-3 py-2.5 text-sm focus:outline-none focus:border-brand transition-colors" disabled={loading} />
            <button onClick={() => sendMessage(input)} disabled={loading || !input.trim()} className="px-3 py-2.5 bg-brand-solid text-on-brand rounded-control hover:bg-brand-hover transition-colors disabled:opacity-50">
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

export default function HelpPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [faqQuery, setFaqQuery] = useState("");
  const [readerHintsReset, setReaderHintsReset] = useState(false);
  const faqItems = FAQ_ITEMS.map((item, i) => ({ item, i })).filter(({ item }) => !faqQuery.trim() || normalizeQuery(`${item.q} ${item.a}`).includes(normalizeQuery(faqQuery)));
  const [showChat, setShowChat] = useState(false);

  return (
    <div className="min-h-full p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-6 md:mb-8">
          <div className="p-2.5 md:p-3 bg-brand-tint rounded-card">
            <BookOpen className="w-6 h-6 md:w-8 md:h-8 text-brand-ink" />
          </div>
          <div>
            <h1 className="text-[28px] md:text-4xl leading-[1.15] font-serif font-medium text-foreground">Pusat Bantuan</h1>
            <p className="text-muted-foreground text-xs md:text-sm">Panduan lengkap Literary Language Lab</p>
          </div>
        </div>

        {/* FAQ Section */}
        <section className="mb-8 md:mb-10">
          <h2 className="text-base md:text-lg font-bold text-foreground mb-3 md:mb-4 flex items-center gap-2">
            <HelpCircle className="w-4 h-4 md:w-5 md:h-5 text-brand-ink" />
            Pertanyaan Umum
          </h2>
          <div className="flex flex-col sm:flex-row gap-2 mb-3">
            <input
              type="search"
              value={faqQuery}
              onChange={(e) => { setFaqQuery(e.target.value); setOpenFaq(null); }}
              placeholder="Cari di pertanyaan umum…"
              aria-label="Cari di pertanyaan umum"
              className="flex-1 min-h-[44px] bg-card border border-border rounded-control px-3 text-sm focus:outline-none focus:border-brand-solid"
            />
            <button type="button" onClick={openFeatureSearch} className="min-h-[44px] px-4 rounded-control border border-border bg-card text-sm font-semibold text-foreground hover:bg-muted">
              Cari fitur (Ctrl+K)
            </button>
            <Link href="/belajar?tur=1" className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-control border border-border bg-card text-sm font-semibold text-foreground hover:bg-muted">
              Ulangi tutorial awal
            </Link>
            <button type="button" onClick={() => { resetReaderHints(window.localStorage); setReaderHintsReset(true); }} className="min-h-11 px-4 rounded-control border border-border bg-card text-sm font-semibold text-foreground hover:bg-muted">Ulangi panduan ikon</button>
          </div>
          {readerHintsReset && <p role="status" className="text-sm text-muted-foreground mb-3">Panduan ikon akan muncul saat kamu membuka buku berikutnya di HP.</p>}
          {faqItems.length === 0 && (
            <p className="text-sm text-muted-foreground mb-3">Tidak ada pertanyaan yang cocok. Coba kata lain, atau tanya Liter AI lewat tombol di pojok kanan bawah.</p>
          )}
          <div className="space-y-2 md:space-y-3">
            {faqItems.map(({ item, i }) => (
              <div key={i} className="bg-card border border-border rounded-control md:rounded-card overflow-hidden">
                <button onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full text-left p-3 md:p-4 min-h-[44px] font-bold text-foreground flex items-center justify-between hover:bg-muted transition-colors">
                  <span className="text-xs md:text-sm pr-4">{item.q}</span>
                  <span className={`transition-transform text-muted-foreground shrink-0 text-xs ${openFaq === i ? "rotate-180" : ""}`}>▼</span>
                </button>
                {openFaq === i && (
                  <div className="px-3 md:px-4 pb-3 md:pb-4 text-xs md:text-sm text-muted-foreground leading-relaxed"><FaqAnswer text={item.a} /></div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Feature Categories */}
        <section className="mb-8 md:mb-10">
          <h2 className="text-base md:text-lg font-bold text-foreground mb-3 md:mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4 md:w-5 md:h-5 text-brand-ink" />
            Jelajahi Fitur
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 md:gap-3">
            {[
              { icon: BookOpen, label: "Baca Buku", desc: "Buku klasik gratis dari OpenLibrary, Gutendex, dan Internet Archive", href: "/baca", color: "text-foreground" },
              { icon: BrainCircuit, label: "Tanya Kala", desc: "Ngobrol sesuai level dan delapan alat analisis teks", href: "/lingowise", color: "text-brand-ink" },
              { icon: BookOpen, label: "Peta Belajar", desc: "Kursus, Modul, dan pelajaran berikutnya", href: "/belajar", color: "text-foreground" },
              { icon: BookOpen, label: "Ruang belajar", desc: "Ruang I–III langsung di sidebar desktop; di HP buka Menu", href: "/ruang", color: "text-foreground" },
              { icon: GraduationCap, label: "Vocab Lab", desc: "Latihan 10 kata dalam tujuh format", href: "/kata/lab", color: "text-brand-ink" },
              { icon: MessageCircle, label: "Forum & Community", desc: "Diskusi forum, klub baca, dan anotasi bersama", href: "/forum", color: "text-foreground" },
              { icon: GraduationCap, label: "Translation Workshop", desc: "Latihan terjemahan English→Indonesia dengan evaluasi AI", href: "/translation-workshop", color: "text-foreground" },
              { icon: Globe, label: "Kata", desc: "Review, kata tersimpan, idiom, grammar, dan teks", href: "/kata", color: "text-foreground" },
              { icon: Gamepad2, label: "Kotak alat", desc: "Alat analisis teks; jelajahi fitur lain melalui Menu dan Ruang", href: "/tools", color: "text-foreground" },
            ].map((item) => (
              <Link key={item.href} href={item.href} className="bg-card border border-border rounded-control md:rounded-card p-3 md:p-4 hover:bg-muted transition-all group flex items-center gap-3 md:gap-4">
                <item.icon className={`w-5 h-5 md:w-6 md:h-6 ${item.color} shrink-0`} />
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-foreground text-xs md:text-sm">{item.label}</h3>
                  <p className="text-[10px] md:text-xs text-muted-foreground hidden sm:block">{item.desc}</p>
                </div>
                <ArrowRight className="w-3 h-3 md:w-4 md:h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
              </Link>
            ))}
          </div>
        </section>

        {/* Quick Tips */}
        <section>
          <h2 className="text-base md:text-lg font-bold text-foreground mb-3 md:mb-4">Tips Cepat</h2>
          <ul className="space-y-1.5 md:space-y-2 text-xs md:text-sm text-muted-foreground">
            <li className="flex gap-2"><span className="text-brand-ink font-bold shrink-0">•</span> Tanya Kala langsung dari kartu di Beranda atau Kata. Contoh pertanyaan hanya mengisi draf; tekan Kirim saat siap. Ketuk Contoh lain untuk mengganti set tanpa mengirim pesan.</li>
            <li className="flex gap-2"><span className="text-brand-ink font-bold shrink-0">1.</span> Ketuk satu kata atau seleksi frasa 2–5 kata untuk membuka 11 lensa arti, lalu pilih Simpan Kata.</li>
            <li className="flex gap-2"><span className="text-brand-ink font-bold shrink-0">2.</span> Gunakan Tongkat Ajaib untuk analisis kalimat, atau Tanya soal bacaan untuk mendiskusikan buku.</li>
            <li className="flex gap-2"><span className="text-brand-ink font-bold shrink-0">•</span> Di pembaca, aktifkan Teks sesuai level, pilih A1–C1 lalu periksa lencananya. Simplify pada Analisis memakai level yang sama meski mode mati.</li>
            <li className="flex gap-2"><span className="text-brand-ink font-bold shrink-0">3.</span> Bacaan yang tersimpan di perangkat dapat dibaca offline. AI dan peminjaman di Internet Archive tetap memerlukan internet.</li>
            <li className="flex gap-2"><span className="text-brand-ink font-bold shrink-0">4.</span> Buka Kata untuk review terjadwal atau latihan singkat di Vocab Lab.</li>
            <li className="flex gap-2"><span className="text-brand-ink font-bold shrink-0">5.</span> Sesuaikan pencahayaan antarmuka (gelap/terang) melalui ikon tema di bagian navigasi.</li>
            <li className="flex gap-2"><span className="text-brand-ink font-bold shrink-0">6.</span> Di desktop, buka Ruang I, II, atau III langsung dari sidebar. Pilihan buka/tutup diingat; ruang halaman aktif otomatis terbuka. Di HP, buka Menu.</li>
          </ul>
        </section>

        {/* Atribusi & lisensi */}
        <section id="atribusi">
          <h2 className="text-base md:text-lg font-bold text-foreground mb-3 md:mb-4">Atribusi &amp; Lisensi</h2>
          <div className="text-xs md:text-sm text-muted-foreground space-y-2">
            <p>
              Daftar Kosakata Inti berasal dari <strong>New General Service List (NGSL) versi 1.2</strong> oleh Browne, C., Culligan, B., dan Phillips, J.,
              tersedia di{" "}
              <a href="https://www.newgeneralservicelist.com" target="_blank" rel="noopener noreferrer" className="text-brand-ink underline">newgeneralservicelist.com</a>{" "}
              di bawah lisensi{" "}
              <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer" className="text-brand-ink underline">Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0)</a>. Definisi bahasa Inggris sederhana dan bentuk kata pada Kosakata Inti juga berasal dari NGSL 1.2.
            </p>
            <p>
              Pemetaan peringkat frekuensi ke perkiraan level CEFR (A1-B2) dibuat oleh Literary Language Lab dan hanya berupa estimasi untuk belajar,
              bukan penilaian CEFR resmi. Teks berjenjang buatan AI ditinjau admin sebelum diterbitkan.
            </p>
            <p>
              Huruf: Michelangelus (studiogusto/Microsoft, tampil bila terpasang di perangkat), Alegreya dan Source Sans 3 (SIL Open Font License).
            </p>
          </div>
        </section>
      </div>

      {/* Floating Liter AI button (only on help page) */}
      {!showChat && (
        <button onClick={() => setShowChat(true)} className="fixed bottom-24 right-4 md:bottom-6 md:right-6 z-40 p-3.5 md:p-4 bg-brand-solid text-on-brand rounded-full shadow-lg hover:shadow-xl transition-all duration-300 flex items-center gap-2 group">
          <MessageSquare className="w-5 h-5 md:w-6 md:h-6" />
          <span className="max-w-0 overflow-hidden group-hover:max-w-[80px] transition-all duration-300 whitespace-nowrap text-xs md:text-sm font-bold">Liter AI</span>
        </button>
      )}

      {/* Liter AI Chat Overlay */}
      {showChat && <LiterAIChat onClose={() => setShowChat(false)} />}
    </div>
  );
}
