# Literary Language Lab

## Tanya Kala dan analisis kalimat ringkas (0.5.36)

Reader kini mempunyai satu tombol **Tanya Kala** yang membuka panel di halaman buku dan memakai riwayat chat Kala. Menutup atau mengecilkan panel mempertahankan percakapan selama halaman terbuka. Ctrl+1 membuka/menutup panel dan Esc menutupnya. Konteks sah berisi judul dan maksimal 3.000 karakter dari posisi bacaan saat ini, termasuk Gutenberg. Kutipan diperlakukan sebagai data dan tidak disimpan dalam konteks percakapan.

Analisis detail meminta surface dan tree ringkas, lalu server menghitung offset UTF-16 dengan validator ketat yang sama. Reasoning effort rendah hanya diteruskan ke model GPT-OSS. Batas 4.096 token dan satu percobaan tetap berlaku. Jawaban terpotong meminta pengguna memilih kalimat lebih pendek; batas penyedia sementara mempunyai pesan terpisah. Parser lama dan highlight tidak berubah. Tidak ada perubahan model, routing penyedia, atau skema database.


Rincian morfosintaksis menambahkan rincian bentuk kata dan tree konstituen pada lookup buku, analisis kalimat, Sentence Architect, dan Grammar Clinic, serta contoh reviewed pada pelajaran yang relevan. Kelas kata, kategori frasa, dan fungsi gramatikal ditampilkan terpisah. Bentuk irregular tetap utuh bila pemenggalan permukaannya tidak dapat dipastikan. Detail dibuka lewat tombol, dengan outline teks dan alternatif tafsir bila tersedia. Hasil generated berlabel dan tidak menjamin ketepatan linguistik. Bacaan asli, terjemahan, highlight, dan alur penilaian lama tetap tersedia. [Kontrak dan batas verifikasi](docs/v6/MORPHOSYNTAX_M1.md).

## Modul Belajar dan morfosintaksis (0.5.35)

Seluruh 150 pelajaran published dalam 30 modul kini memiliki revisi server aktif yang cocok, dengan 450 definisi aktivitas private. Aktivasi additive menambah 147 pelajaran dan 441 kunci sambil mempertahankan tiga revisi pilot, riwayat retired, dan bacaan lengkap. Bila revisi tidak tersedia atau hash tidak cocok, Baca lengkap tetap muncul. Lihat [aktivasi, pemulihan, dan batas verifikasi](docs/v6/JOURNEY_ALL_E1.md).

Setiap pelajaran menyediakan dua aktivitas sela dan satu praktik akhir yang sesuai topik. Tekan **Mulai latihan** untuk membuat atau melanjutkan sesi server. Membuka, memuat ulang, atau melakukan prefetch halaman tidak memulai sesi. **Baca lengkap** mempertahankan materi, sumber, tugas, dan tombol penyelesaian lama.

Manifest pilot aktif memakai revisi `pilot-r2-20261212`. Ekspor seed membedakan kolom text dari JSONB; recovery mempertahankan riwayat revisi retired, mengunci tabel, dan memeriksa seluruh field sebelum commit.

Jawaban pertama atau tindakan **Lihat penjelasan** disimpan secara atomik di server. Permintaan ulang memakai hasil yang sama; jawaban berbeda ditolak. Penjelasan yang dibuka dihitung sebagai latihan berbantuan. Latihan ini tidak mengubah CEFR, SRS, bukti kemampuan, atau penyelesaian resmi pelajaran, dan tidak membutuhkan AI berbayar. Jika konfigurasi, hash, atau layanan kesiapan tidak tersedia, bacaan lengkap tetap muncul. Migrasi 0040/0041 dipasang sebelum merge aplikasi; hasil deploy dan smoke produksi dicatat terpisah.

## Perbaikan akses dan signup P1 (0.5.32)

Kandidat migrasi membatasi perubahan teks ke pemilik atau admin, mempertahankan baca publik dan hak hapus yang ada, serta mencegah pemindahan kepemilikan. Avatar baru memakai namespace akun dengan metadata pemilik Storage yang sesuai. Avatar lama tetap dapat dibaca dan tidak dapat diubah. Trigger signup memakai skema profil sekarang, mengabaikan role dari metadata, dan menangani benturan username tanpa menimpa profil.

Patch P1 beserta koreksi izin helper Avatar sudah diterapkan bersama versi 0.5.32. Kode email berada di luar cakupannya. Lihat [perilaku keamanan, prasyarat migrasi, uji SQL dan rollback penahanan aman](docs/security/P1.md). Bukti PostgreSQL native tidak menggantikan pengujian HTTP Supabase Auth/Storage; hasil dan batas verifikasi layanan dicatat terpisah.

**Belajar bahasa Inggris melalui bacaan, pelajaran terarah, latihan kosakata, dan percakapan bersama Kala.**

[Buka situs](https://www.literarylanguagelab.my.id) · [English documentation](README.md)

Panduan ini mencakup versi 0.5.33, termasuk pembaruan lensa kata, Teks sesuai level (0.5.6), pembaruan audit sumber modul Struktur Kalimat Dasar tanggal 6 Desember 2026, dan pembaruan navigasi Ruang desktop. Ketersediaan konten dan AI mengikuti pengaturan admin serta migrasi yang terpasang.

## Perbaikan skor dan pemutar Listening (0.5.31, kandidat PR)

Dikte kini menghitung kecocokan transkrip yang dinormalisasi melalui jarak edit token berurutan. Skor selalu nol sampai seratus; repetisi, kata hilang, substitusi dan tambahan kata memengaruhi hasil. Nilai ini bukan ukuran kemampuan menyimak terkalibrasi. Audio unggahan tanpa transkrip acuan menjadi latihan tanpa nilai dan tidak mengirim evidence skor. Kuis kosong tidak menghasilkan nilai angka yang tidak sah. Progres historis tetap.

Audio berkas dan suara browser memiliki kontrol putar, jeda, lanjut, ulang dan kecepatan. Mengubah kecepatan suara browser memulai bacaan dari awal; bila sedang dijeda, pemutaran berikutnya dimulai dari awal. Suara yang tidak didukung atau gagal diputar menampilkan pesan. Pergantian latihan dan navigasi membatalkan suara, request pembuatan latihan dan audio, melepas sumber audio serta mencabut URL blob unggahan.

Audio berkas tetap memiliki kontrol posisi dan volume bawaan browser. Putar dan jeda dari kontrol bawaan juga memperbarui status pemutar; suara browser memakai kontrol tersendiri.

Patch disiapkan sebagai PR GitHub terpisah setelah pemeriksaan lokal dan QA independen. Merge produksi tetap menunggu review koordinator. Uji memakai transkrip sintetis, mock suara dan WAV lokal hening tanpa akun, DB write atau AI berbayar. Mutu suara yang terdengar, perilaku jeda perangkat asli dan sesi produksi terautentikasi belum diverifikasi. Temuan Ruang I lain serta pilot pelajaran di luar patch ini.

## Ikon merek buku terbuka dan pena (0.5.27)

SVG hijau?emas terpilih menjadi sumber favicon, ikon aplikasi, ikon instalasi dan merek di beranda, login serta sidebar. Ikon navigasi dan fitur tetap. Turunan kompatibilitas meliputi PNG192/512, Apple180 dan ICO16/32/48. Ikon maskable memakai kanvas hijau penuh dengan seluruh simbol di dalam lingkaran aman tengah. Buat ulang turunannya dengan `node scripts/export-brand-icons.mjs`.

Service worker manual menyegarkan aset merek berversi tanpa menghapus cache buku, progres atau offline. Plugin pembuat worker dinonaktifkan agar build webpack tidak menimpa kebijakan tersebut atau mendaftarkan worker pesaing. Tiap URL ikon punya satu pemilik. Launcher OS dapat memperbarui ikon lebih lambat; launcher perangkat asli belum diverifikasi.

## Sumber modul, gelombang 4 (0.5.25)

Sebelas modul terakhir (kosakata, budaya, dan struktur bahasa) mengganti 231 referensi Wikipedia dengan sumber hasil audit, sehingga total 577 penggantian di 27 modul selesai. Tidak ada lagi tautan Wikipedia di berkas konten modul. Isi pelajaran dan kuis tidak berubah pada gelombang ini. Pelajaran terbit dibaca dari database, jadi pembaca baru melihat sumber baru setelah database disinkronkan.

## Sumber modul, gelombang 3 (0.5.24)

Delapan modul sastra dan keterampilan menulis (Menerjemahkan Karya Fiksi, Pengantar Sastra Inggris, Menulis Analisis Sastra, Pemikiran Teori Kritis, Membaca Kritis, Menulis Esai, Menulis Paragraf & Surat, Merangkum) mengganti 173 referensi Wikipedia dengan sumber akademik dan lembaga hasil audit. Isi pelajaran dan kuis tidak berubah. Pelajaran terbit dibaca dari database, jadi pembaca baru melihat sumber baru setelah database disinkronkan.

## Sumber modul, gelombang 2 (0.5.23)

Lima modul penerjemahan dan riset (Analisis Teks Sumber, Dasar Penerjemahan, Teori Penerjemahan, Penyuntingan Terjemahan, Meneliti Terjemahan) mengganti 116 referensi Wikipedia dengan sumber akademik dan lembaga hasil audit. Isi pelajaran dan kuis tidak berubah. Pelajaran terbit dibaca dari database, jadi pembaca baru melihat sumber baru setelah database disinkronkan.

## Pelengkap di Bedah Sintaks (0.5.22)

Bedah Sintaks kini memisahkan Pelengkap dari Objek, sehingga ada enam warna: Subjek, Predikat, Objek, Pelengkap, Penjelas, dan Penghubung. Frasa verba majemuk seperti "came to be called" diminta sebagai satu Predikat. Pengujian memakai fixture sintetis, jadi akurasi AI nyata belum diverifikasi.

## Sumber modul, gelombang 1 (0.5.21)

Tiga modul (Terjemahan Domain Khusus, Membaca Cepat & Ide Pokok, Menerjemahkan Teks Informatif) mengganti 57 referensi Wikipedia dengan sumber lembaga dan akademik hasil audit. Pelajaran terjemahan kesehatan kini melarang nol di belakang pada dosis bilangan bulat dan mewajibkan nol di depan untuk dosis di bawah satu. Pelajaran membaca melunakkan batas waktu dan menambahkan atribusi ringkasan. Ini perubahan berkas konten di repo: pelajaran terbit dibaca dari database, jadi pembaca baru melihatnya setelah konten database disinkronkan.

## Cakupan warna Bedah Sintaks (0.5.20)

Bedah Sintaks kini mewarnai lima peran: Subjek, Predikat, Objek/Pelengkap, Penjelas, dan Penghubung. Tanda baca dan bagian lain tetap netral. Legenda ringkas ada di dalam kotak status yang rata kiri, menggantikan bilah legenda lama. Model AI dan perilaku keandalan tidak berubah. Pengujian memakai fixture sintetis, jadi akurasi AI nyata belum diverifikasi.

## Keandalan Bedah Sintaks (0.5.19)

Teks asli tetap terlihat saat loading, gagal, atau hasil sebagian. Status terpisah membedakan selesai secara teknis, bagian gagal, dan analisis terbatas akibat token tidak cocok. Other tetap netral; tidak semua kata perlu warna atau pola SVO. Coba lagi hanya mengulang bagian gagal/terbatas, maksimal tiga request paralel dengan batas client20detik dan pembatalan saat ditutup/sumber berubah. Segmentasi menjaga offset dan konteks kalimat; kalimat lebih dari6.000karakter tetap terlihat tanpa request AI. Kontrak API satu object dengan token text/role dan pesan error aman. Model, budget token dan konfigurasi produksi tetap; tanpa repair/fallback otomatis.

Golden fixture sintetis diperiksa independen untuk klausa utama, pasif, subordinat, koordinasi dan intransitif. QA fixture tidak membuktikan validitas atau akurasi keluaran provider nyata. Tidak ada panggilan AI berbayar saat QA.

## Navigasi Word Lookup (0.5.18)

Word Lookup A–Z kini tepat di bawah Terjemahkan pada Alat desktop, termasuk pintasan berlabel di sidebar ringkas. Kamus menyalakan tautannya sendiri; di HP Menu menyala dengan lima tujuan yang sama. Isi kamus, filter alfabet, pencarian, pintasan hub dan data tersimpan tetap.

## Kosakata Inti: batch A1 keenam (0.5.17)

Batch ini menyiapkan25 entri rank126-150, ID/POS/contoh Inggris orisinal. EN hanya number/high/talk diperbaiki; EN22lain/rank/level/forms/theme/batchsebelumnya tetap. Own adjective,startnoun,interestverb,schoolgedung,lateakhirperiode. Putted tidak diajarkan sebagai past put; forms tidak diubah.

Dua review25/25 hash sama; koordinator memasang SQL guarded terpisah setelah review. Deploy tidak otomatis menerbitkan data.150 dari500 A1 hanya sesudah publikasi, bukan validasi CEFR empiris. Runtime/UI/Lab/importer/vocabulary/jadwalReview tetap. Materi/bukti:data/core-a1-batch06 dan docs/v6/core-a1-batch06.

## Kosakata Inti: batch A1 kelima (0.5.16)

Batch ini menyiapkan25 entri rank101-125, arti Indonesia/POS/contoh Inggris orisinal. EN hanya child/last/too/problem diperbaiki sesuai keputusan; EN21 lain/rank/level/forms/theme/batchsebelumnya tetap. Life memakai sense makhluk hidup kolektif, place verb meletakkan, lot dalam a lot of.

Terriya dan Astraiya masing-masing25/25 pada hash sama. Koordinator memasang SQL guarded sesudah review; deploy tidak menerbitkan data otomatis. Cakupan125 dari500 A1 hanya sesudah publikasi, bukan validasi CEFR empiris. Per level/Tambah10/vocabulary/jadwal Review pengguna tetap. Materi dan bukti: data/core-a1-batch05 dan docs/v6/core-a1-batch05.

## Kosakata Inti: batch A1 keempat (0.5.15)

Batch ini menyiapkan25 entri rank76-100 dengan arti Indonesia, POS dan contoh Inggris orisinal. EN hanya right/even/most/back diselaraskan sesuai keputusan editorial; EN21 lainnya, rank, perkiraan level, forms, tema dan batch sebelumnya tetap.

Terriya dan Astraiya meninjau25/25 pada hash sama. Koordinator menerapkan patch forward/reverse guarded sesudah review; deploy tidak otomatis menerbitkan data. Cakupan100 dari500 A1 hanya setelah publikasi, bukan seluruh A1 atau validasi CEFR empiris. Per level/Tambah10 dan vocabulary/jadwal Review pengguna tetap. Materi dan bukti di data/core-a1-batch04 serta docs/v6/core-a1-batch04.

## Kosakata Inti: batch A1 ketiga (0.5.14)

Batch ini menyiapkan25 entri rank51-75: arti Indonesia, contoh orisinal dan POS untuk satu sense pembelajaran. Definisi EN hanya up, some dan could diselaraskan dengan keputusan editorial; EN22 lainnya, rank, perkiraan level, forms, tema dan batch sebelumnya tetap.

Terriya dan Astraiya masing-masing meninjau25/25 pada hash sama. Koordinator menerapkan patch forward/reverse guarded setelah review; deploy tidak otomatis menerbitkan data. Cakupan menjadi75 dari500 A1 hanya setelah publikasi, bukan seluruh A1 atau bukti CEFR tervalidasi. Per level/Tambah10 tetap, vocabulary dan jadwal Review pengguna tidak dimigrasi. Materi dan bukti tersimpan di data/core-a1-batch03 serta docs/v6/core-a1-batch03.

## Kosakata Inti: batch A1 kedua (0.5.13)

Batch ini menyiapkan 25 entri berikutnya pada rank26-50, dengan satu sense, POS, arti Indonesia dan contoh Inggris orisinal yang alami. Definisi EN, rank, perkiraan level, forms, tema dan batch01 tetap. Setelah koordinator menerbitkan batch02, cakupan yang ditinjau menjadi 50 dari 500 entri A1; bukan berarti seluruh A1 sudah lengkap atau tervalidasi CEFR.

Per level dan Tambah10 aman dari batch01 digunakan tanpa perubahan perilaku. Materi, dua approval editorial dan SQL forward/reverse guarded ada di data/core-a1-batch02, docs/v6/core-a1-batch02 dan supabase/content-patches. Build/deploy tidak otomatis memasang patch; koordinator meninjau dan menerapkannya. Vocabulary/SRS pengguna tidak dimigrasi. Catatan EN existing dipisahkan tanpa koreksi pada batch ini.

## Kosakata Inti: batch A1 pertama (0.5.12)

Rilis ini menyiapkan 25 entri A1 yang sudah ada, rank1-25, dengan satu sense pembelajaran, POS, arti Indonesia dan contoh Inggris orisinal yang alami. Dua reviewer menyetujui 25/25 entri. Hanya definisi EN he yang salah fungsi diperbaiki; rank, perkiraan level, forms dan tema tetap. Ini pilihan makna terbatas, bukan klasifikasi CEFR tervalidasi atau kamus seluruh bentuk kata.

Per level menampilkan arti ID yang tersedia, definisi EN pendukung dan contoh. Tambah10 menyalin ID, fallback EN bila belum ada. Galat pembacaan ownership menghentikan simpan. Insert dengan conflict-do-nothing menjaga kata serta SRS pengguna, termasuk race duplicate; added menghitung insert nyata.

Materi, atribusi, dua review dan SQL guarded/reverse ada di data/core-a1-batch01 dan supabase/content-patches. Koordinator memasang patch setelah review; deploy aplikasi tidak otomatis menerbitkan data. Kosakata pengguna lama tidak diubah. Jangan rerun importer generik untuk batch ini karena bisa menimpa pengayaan. Batas pool Lab, homograf, endpoint simpan Lab dan dukungan infleksi tetap pekerjaan terpisah.

## Saran Placement (0.5.11)

Tes selesai hanya menyimpan saran. Hasil menampilkan level profil saat ini dan pilihan manual kosong. Profil berubah setelah pengguna memilih level dan menekan Gunakan level pilihan. Penyimpanan manual beserta reset skill dan riwayat bersumber manual bersifat atomik; galat tidak ditampilkan sebagai sukses. Hasil historis tidak diterapkan ulang. Algoritme adaptif tetap belum dikalibrasi. Migrasi aditif 0038 wajib dipasang sebelum merge aplikasi: RPC saran dan manual baru berversi, RPC lama dipertahankan untuk kompatibilitas rollout, dan aplikasi gagal tertutup jika RPC baru belum tersedia. Pencabutan RPC lama perlu keputusan rollout terpisah.

## Keamanan sesi Placement Test (0.5.10)

Soal dan kunci disimpan dalam sesi khusus server. Server mencatat jawaban, menolak skor/level kiriman klien, melanjutkan sesi belum selesai, dan menyimpan hasil saran dalam satu transaksi tanpa mengubah profil, skill, evidence atau riwayat. Submit bersamaan mengembalikan hasil tersimpan yang sama. Sesi berlaku satu jam; maksimal tiga sesi baru per hari ditambah batas permintaan yang sudah ada. Aturan adaptif 10 soal lama tetap dan belum dikalibrasi: hasil berlabel estimasi, bukan sertifikasi CEFR. Pilihan level manual tetap ada. Selama pemeriksaan sesi awal, tindakan dinonaktifkan sampai server menjawab agar respons resume lama tidak menimpa pilihan manual baru. Migrasi 0037 wajib dipasang sebelum kode ini diterapkan. Hasil resmi ada di sesi baru; alur baru tidak membaca atau mempercayai tabel hasil penempatan lama yang bisa ditulis pengguna.

## Catatan pendamping modul (0.5.9)

Pelajaran modul tetap meminta pembaca memeriksa penjelasan dengan isi pelajaran. Panel bantuan menampilkan ?Periksa kembali dengan isi pelajaran di atas.?, hasil sederhana menampilkan ?Penjelasan lebih sederhana. Periksa kembali.?, dan nama pengirim menjadi ?Pendamping?. Tidak ada klaim dibuat manusia atau jawaban terverifikasi; materi, sumber, tata letak, dan perilaku tetap sama.

## Keterangan ikon sentuh (0.5.8)

Ikon pembaca dan navigasi bersama menampilkan keterangan Indonesia saat hover, fokus keyboard, atau tekan lama 450 ms. Ketuk biasa langsung menjalankan aksi; tekan lama menahan aksi, gerakan lebih dari 10 piksel membatalkan, dan keterangan sentuh tutup setelah 1,5 detik atau sentuhan di luar. Label utama pembaca tetap terlihat di HP. Panduan pertama tiga detik bisa diulang dari Bantuan. Susunan 11 lensa dalam 4 kelompok, tab Bunyi analisis kalimat, dan Teks sesuai level dipertahankan. Lihat [verifikasi dan batasnya](docs/v6/L-REPORT.md).

## Pembaruan lensa kata

Versi 0.5.7 mengelompokkan panel arti menjadi **11 lensa dalam 4 kelompok**: Makna (Fokus sastra, Terjemahan, Nuansa & sinonim), Bunyi (Pelafalan, Rima), Asal & budaya (Asal kata, Budaya, Kutipan di buku ini), dan Struktur (Grammar, Kolokasi, Peta makna). Id lensa lama tetap diterima lewat alias; Lyricism dan Metaphors pindah ke analisis kalimat.

- **Kutipan di buku ini** menggantikan lensa Quote. Lensa ini mencari kalimat lain di buku yang sedang dibuka yang memuat kata terpilih (batas kata, bentuk turunan sederhana, atau frasa utuh), menampilkan jumlah kemunculan, lalu maksimal lima kutipan yang tersebar di buku beserta Bab dan Hal. Ketuk kutipan untuk lompat ke halamannya dan menyorot kalimat; panel tetap terbuka. Tanpa AI dan tanpa kutipan karangan. Tombol opsional membandingkan pemakaian hanya dari kutipan yang tampil.
- Satu aturan bahasa: level Anda menentukan bahasa penjelasan, kecuali Anda memilih Selalu Indonesia atau Selalu English di Pengaturan; Terjemahan selalu Indonesia.
- Pelafalan (IPA), Rima, Kolokasi, Peta makna, dan kandidat sinonim berasal dari data Datamuse lewat server (timeout 4 detik, cache sehari). Bila data tidak tersedia, lensa memakai AI dan diberi label perkiraan AI. Setiap jawaban menyebut apakah berbantuan AI atau berbasis data.
- Galat tidak lagi fatal: jawaban Peta makna atau Kolokasi yang rusak menampilkan pesan dan tombol Coba lagi; batas pemakaian (429), AI tidak tersedia (503), dan galat lain punya pesan berbeda. Respons terlambat tidak menimpa kata yang lebih baru, dan pesan galat tidak mungkin tersimpan lewat Simpan Kata, yang kini menyimpan definisi ringkas.
- Cache server untuk jawaban AI lensa disiapkan di migrasi `0036_lens_answers.sql`. Migrasi ini sudah diterapkan ke produksi pada 7 Desember 2026; kode tetap jalan tanpa tabel itu. Datamuse mengumumkan API key akan diwajibkan mulai 1 Februari 2027.

## Audit sumber: Bunyi Bahasa dan Bahasa Indonesia untuk Penerjemah

Versi 0.5.5 mengganti daftar sumber pada dua belas berkas modul dengan 43 rujukan dari lembar audit yang disetujui. Dua penjelasan konsonan dan lima kaidah ejaan diperbaiki bersama latihan terkait. Lencana **Perlu dicek** mempertahankan kesenjangan bukti; status **OK** hanya berlaku pada bagian yang dicatat dalam audit, bukan seluruh isi pelajaran. Pelafalan bentuk jamak dalam contoh choose/shoes masih perlu verifikasi langsung.

[Laporan penerapan](docs/content-audits/s6-s7/REPORT.md) mencatat tujuh koreksi, batas cakupan, hasil parser dan bukti uji. SQL dari parser dan patch pembaliknya disiapkan untuk tinjauan koordinator; pembukaan PR tidak menjalankannya ke produksi.

## Teks sesuai level (0.5.6)

Pembaca menyediakan A1 · Pemula, A2 · Dasar, B1 · Menengah, B2 · Menengah atas, dan C1 · Mahir. Level awal satu di bawah profil, minimal A1; tanpa profil memakai A2. Pilihan terakhir diingat per buku di perangkat. Aktifkan **Teks sesuai level**, pilih level dan tampilan ganti teks, bawah, atau layar belah. **Simplify** dalam ✨ Analisis mengikuti pilihan ini meski mode baca dimatikan.

Penulisan ulang mempertahankan alur, urutan, nama, emosi, dan dialog tanpa meringkas. A1–B2 memakai panduan editorial batas kalimat 10/14/20/28 kata serta band dan target NGSL yang sama dengan pemeriksa teks berjenjang. Ini bukan sertifikasi CEFR. C1 memodernkan kata arkais sambil mempertahankan gaya sastra, tanpa persentase cakupan.

A1–B2 diperiksa terhadap seluruh halaman Kosakata Inti. Bila di bawah target, AI mencoba sekali lagi dan hasil dengan cakupan terbaik dipakai. Lencana menunjukkan cakupan terukur, sebagian kata di atas level, atau belum diperiksa bila daftar kata tidak tersedia. Cache memakai hash teks persis, level, dan versi aturan; cache hit tidak memakai batas AI. Server hanya menerima level A1–C1 dan teks tidak kosong maksimal 2.000 karakter.

Migrasi `0035_simplified_paragraphs.sql` menyediakan cache khusus service role server, dengan RLS dan tanpa akses browser. Migrasi ini sudah diterapkan ke produksi pada 7 Desember 2026; tanpa tabel itu, penyederhanaan berjalan tanpa cache persisten. Tidak ada dependency atau environment variable baru.


## Tanya Kala di HP dan desktop

Halaman chat memilih empat contoh dari kategori berbeda dalam bank 48 pertanyaan: grammar, koreksi kalimat, kosakata dan idiom, bacaan dan sastra, terjemahan, serta menulis. Rentang CEFR adalah perkiraan editorial kesulitan pertanyaan; pemilihan mengikuti level pengguna ±1 tingkat, atau A2–B1 bila belum punya level.

Set dipilih saat halaman dibuka; ketuk **Contoh lain** untuk menggantinya. Tidak ada pergantian dengan timer. Browser menyimpan hanya ID contoh terakhir per akun untuk menghindari set yang sama; penyimpanan yang diblokir tidak menghalangi pemakaian. Maksimal dua contoh memakai kata tersimpan terbaru, kata jatuh tempo review, atau judul buku di rak akun yang login. Server hanya membaca data akun tersebut; data baru dikirim ke AI ketika pengguna mengirim pesan. Enam sapaan mencakup pagi, siang, dan malam menurut jam perangkat. Beranda dan Kata memakai bank yang sama.

Beranda menampilkan kartu **Tanya Kala** langsung setelah kartu langkah berikutnya. Ketuk **Tulis pertanyaanmu…** untuk membuka chat dan memfokuskan kolom pesan, atau pilih salah satu dari dua contoh untuk mengisi draf. Draf tidak langsung dikirim.

Hub Kata menampilkan **Tanya Kala soal kata** setelah Review. Isi kata atau frasa lalu ketuk **Tanya** untuk membuka konteks kata; kolom kosong membuka chat biasa. Tanya Kala juga menjadi item pertama di Menu. Bilah bawah tetap lima tombol dan sidebar desktop tetap tersedia.

/lingowise dan alias /tanya-kala menerima ?tanya= (maksimal 300 karakter, karakter kontrol dibuang). Kata di-trim dan dibatasi 60 karakter. Hanya tautan dengan ?fokus=1 yang memfokuskan kolom saat tiba; kunjungan biasa tidak membuka keyboard HP. Form kata tetap bekerja tanpa JavaScript. Tidak perlu migrasi atau environment variable baru.

## Mulai belajar

1. Pilih level awal saat onboarding atau ikuti tes penempatan.
2. Buka **Belajar** di `/belajar`, lalu lanjutkan modul berjalan atau pilih modul lain. Urutan disarankan, tidak dikunci.
3. Buka buku, ketuk kata yang belum dikenal, lalu simpan kata yang ingin dilatih.
4. Buka **Kata** untuk review terjadwal atau Vocab Lab. Tanyakan penjelasan kepada Kala bila perlu.

Tutorial awal lima langkah mengenalkan tujuan utama aplikasi. Ulangi melalui Pusat Bantuan di `/help`. Kemajuan bersifat pribadi, tanpa poin, streak, peringkat, atau kompetisi.

## Navigasi dan Ruang

Tujuan utama: **Beranda, Belajar, Baca, Kata, dan Menu**. HP memakai bilah bawah, desktop memakai sidebar. Terjemahkan, Kotak alat, dan Tanya Kala juga tersedia di sidebar. **Ruang I · Belajar Bahasa Inggris**, **Ruang II · Membaca & Sastra**, dan **Ruang III · Menerjemahkan** mengelompokkan fitur menurut tujuan. Kotak alat berisi alat analisis teks; tidak menggantikan Ruang, Kursus Dasar, Modul Belajar, Frasa Harian, atau tes.

Pada versi 0.5.2, sidebar desktop menampilkan **Ruang I, Ruang II, Ruang III, dan Koleksi saya langsung**. Tiap kelompok menampilkan jumlah alat dan bisa dibuka atau ditutup; pilihan diingat per perangkat, sedangkan kelompok yang memuat halaman aktif otomatis terbuka. Seksi, tautan, dan hitungannya memakai sumber yang sama dengan Menu HP di `/menu`. **Lainnya** berisi Komunitas, dan Kotak alat tetap tersedia. Sidebar yang diciutkan menjadi rel ikon yang membuka halaman tiap ruang. Gunakan Menu atau pencarian fitur untuk menemukan tujuan. Keterangan ikon ramah sentuh tersedia pada versi 0.5.8.

Tekan **Ctrl+K** (Cmd+K di Mac) atau tombol Cari. Pilih **Cari di materi** untuk mencari judul dan isi pelajaran. Kursus serta Modul mengikuti pengaturan publikasi admin.

## Peta Belajar, pelajaran, dan CEFR

Peta menggabungkan Kursus Dasar A0–A2 dengan tahap Modul Belajar. Ada kode modul, posisi sekarang, kemajuan menuju level berikutnya, dan tombol Lanjutkan. Beranda mengambil langkah berikutnya dari sumber yang sama. Tampilan buku cerita menyediakan rak buku, jalur berkelok, tema terang/gelap, pengurangan gerak, serta daftar lengkap.

Pelajaran mendukung estimasi waktu baca, alasan pentingnya topik, istilah yang bisa diketuk, diagram bertahap, audio normal/pelan, salin, dan pelajaran berikutnya. Elemen tampil bila kontennya tersedia.

Rujukan CEFR membedakan **capaian**, **prasyarat**, dan **tidak berlaku** untuk pelajaran bahasa Indonesia, dengan tautan deskriptor Companion Volume 2020. Kelompok kursus A0/A1/A2 terpisah dari rujukan CEFR unit. Tahap Modul bukan sertifikat CEFR. Konten yang muncul bergantung pada publikasi dan pemetaan database.

## Baca: pencarian, rak, dan pembaca

**Baca** di `/baca` menggabungkan pencarian **OpenLibrary, Gutendex, dan Internet Archive** dengan Rak bacaan. Tautan rak membawa judul dan penulis; sampul asli ditampilkan bila tersedia, dengan punggung buku berjudul saat sampul gagal. Judul pengganti tidak disimpan.

Internet Archive memisahkan **Baca di sini** untuk domain publik dan **Pinjam** untuk buku modern. Pinjam membuka archive.org, memerlukan akun dan ketersediaan pinjaman di sana, serta tidak menyertakan arti kata atau pendamping baca aplikasi. Pembacaan di aplikasi memeriksa metadata hak cipta, memilih teks bersih bila ada, dan merapikan teks pindaian menjadi paragraf; salah OCR masih mungkin terjadi. Puisi dalam teks bersih tetap berbait. Bacaan yang sudah dibuka dapat tersimpan untuk offline, tetapi AI tetap memerlukan koneksi dan penyedia aktif.

### Arti kata dan analisis kalimat

- **Ketuk atau klik satu kata** untuk membuka panel arti. Seleksi **2–5 kata** membuka panel setelah seleksi berhenti berubah; tidak lagi menunggu jari diangkat sesudah tekan lama.
- Gulir, tekan lama, tautan, tombol, serta tooltip idiom/budaya menjalankan perilakunya sendiri. Saat **Tongkat Ajaib** aktif, ketukan menganalisis kalimat.
- Panel menyediakan **11 lensa dalam 4 kelompok**, suara, konteks, dan Simpan Kata. Di HP panel muncul dari bawah, bisa dibesarkan, isinya bisa digulir, dan tombol simpan tetap terjangkau di atas navigasi. Kata disorot sementara.
- Petunjuk sekali mengenalkan ketuk kata. Penanganan sentuh sudah diuji otomatis lewat emulasi Chrome; hasil ini tidak membuktikan perilaku semua perangkat Android/iOS nyata.
- Alat baca lain tetap tersedia: pendamping baca, analisis kalimat, audio, penyederhanaan teks, pewarnaan sintaksis, kuis pemahaman, dan persiapan kosakata sesuai pengaturan.

## Kata, Vocab Lab, Grammar, dan Teks

Hub `/kata` memiliki empat tab: **Kata, Vocab Lab, Grammar, dan Teks**. Kata memuat review, kata tersimpan, Kosakata Inti, Kamus, Idiom, Glosarium, dan alat kata. Grammar mengelompokkan topik menurut level tersimpan dan menyembunyikan kelompok kosong. Teks memuat bacaan berlevel, Buat & Tambah Teks, dan OCR Lens. Alamat lama library, pencarian buku, grammar, dan flashcard mengalihkan ke tujuan baru.

**Vocab Lab** di `/kata/lab` adalah latihan singkat 10 kata tanpa AI. Tujuh formatnya: **Kartu, Pilihan ganda, Pasangkan, Ketik kata, Isi kalimat, Dikte, dan Terjemahkan**. Sumbernya kata tersimpan (yang jatuh tempo atau lemah didahulukan) atau Kosakata Inti sesuai level. Kekurangan kata tersimpan diisi Kosakata Inti dengan pemberitahuan. Hasil kata tersimpan memperbarui jadwal SM-2 yang sama dengan Review; kata inti baru ikut jadwal jika disimpan. Dikte memakai dukungan suara browser. Halaman flashcard lama mengalihkan ke sini.

Idiom memisahkan **Daftar idiom** kurasi dan **Idiom milikku**, dengan pencarian, filter level, arti, sumber kamus, dan Simpan ke Kata. Level bersifat perkiraan, bukan klasifikasi resmi. Koleksi kosong ditampilkan jujur; tersedianya halaman tidak berarti semua instalasi sudah memiliki seed konten.

## Tanya Kala dan Pusat Bantuan

Tanya Kala di `/lingowise` (juga `/tanya-kala`) membuka tab **Ngobrol**, dengan empat pertanyaan pembuka dan penjelasan mengikuti level CEFR serta konteks pelajaran, bacaan, atau kata yang diberikan. Jawaban mendukung Markdown dan salin. Berhenti menunggu tidak menjamin proses di penyedia sudah dibatalkan. Riwayat milik tiap akun bila migrasi chat sudah terpasang; jika belum, percakapan memakai cadangan sesi.

Tab **Alat analisis** tetap memuat delapan alat: Dialect Diver, Tone & Grammar, Vibe Translator, Mood Transformer, Diction Lab, Era Translator, Sentence Architect, dan Rhetorical Spotter. Ngobrol tidak menghapus alat lama. Pose mendengar, berpikir, menjawab, dan galat mengikuti preferensi animasi, pengurangan gerak, serta jeda saat tab tersembunyi.

Pusat Bantuan `/help` berisi FAQ yang bisa dicari, panduan, pengulangan tutorial, dan **Liter AI** untuk cara memakai aplikasi. Panduan Ruang dan Tips Cepat menjelaskan akses langsung di desktop, status buka/tutup yang diingat, dan ruang aktif yang otomatis terbuka. Liter AI terpisah dari Tanya Kala serta pendamping baca. Daftar tautannya dibuat dari menu yang terdaftar.

## Profil, tes, dan Kata hari ini

Profil menyatukan level, lima keterampilan beserta kemajuan dan bukti, langkah berikutnya, serta Tes Naik Level dalam **Rapor level**. Ringkasan dan aktivitas memakai bahasa Indonesia. Lencana dan penghitung idiom lama dihapus; informasi komunitas tampil terpisah. Tes Naik Level bisa diambil tanpa memenuhi semua saran kesiapan, mengikuti masa jeda yang tanggalnya ditampilkan. Tes penempatan membantu memilih level awal dan berbeda dari Tes Naik Level.

Kartu Kata hari ini dan panelnya memakai kata serta arti yang sama. Pemilihan mengutamakan kata inti sesuai level yang belum disimpan, lalu kata tersimpan yang lemah, lalu daftar cadangan.

## Terjemahan, latihan, komunitas, dan privasi

Fitur lain tetap dapat ditemukan melalui Ruang atau Cari: Kursus Dasar, Modul Belajar, Frasa Harian, Kesalahan Umum, Pasangan Bunyi, Skimming & Scanning, Grammar Clinic, dialog, listening, alat terjemahan, dan Kotak alat. Translation Workspace bekerja per segmen; saran suntingan Indonesia baru mengubah teks setelah Terapkan dan bisa diurungkan. Statistik menjelaskan rumusnya dan bukan nilai resmi. Translation Workshop dan Translation Memory tetap terpisah.

Klub baca, forum, jejaring, pesan, dan anotasi komunitas tetap tersedia. Pengaturan memuat preferensi baca/animasi, ekspor CSV, serta kontrol privasi. PWA tidak membuat fitur AI bekerja offline.

## Admin: penyedia AI dan MCP

Admin dapat memilih preset penyedia atau endpoint khusus, menguji koneksi, mengambil dan menyinkronkan model, menyunting kemampuan/harga, mengatur routing massal, serta menguji fitur. Metadata yang tidak disediakan penyedia dapat berupa perkiraan dan perlu ditinjau. Model yang hilang dinonaktifkan; routing dapat memakai cadangan. OCR memakai model vision aktif atau rute yang diatur, tanpa nama model tetap. OpenRouter mendukung OAuth PKCE.

Admin MCP di `POST /api/mcp` memakai Streamable HTTP. Halaman `/admin/mcp` membuat token pribadi berkedaluwarsa yang bisa dicabut, ditampilkan sekali dan disimpan sebagai hash, serta menyediakan konfigurasi klien. Alat mengelola konten, AI, dan data pengguna yang didukung, dengan pembatasan laju, pemeriksaan peran, serta audit. Alat tidak membuka API key penyedia atau menghapus akun; tindakan destruktif mengikuti batas tiap alat. Token wajib dirahasiakan.

Migrasi dan seed adalah prasyarat operasional yang status produksinya tidak bisa disahkan hanya oleh README: `0029` untuk pemetaan CEFR, `0031` idiom kurasi, `0032` riwayat Kala, dan `0033` Admin MCP. Tinjau lalu pasang berurutan sesuai kebutuhan. Skrip pemetaan CEFR hanya mencetak dry-run kecuali argumen penerapan serta konfirmasi host diberikan. Jangan commit kredensial. Koreksi pada konten modul yang sudah terbit dikirim sebagai berkas SQL yang ditinjau di `supabase/content-patches/` (dihasilkan dari berkas modul dengan parser yang sama seperti `scripts/import-modules.mjs`, dibungkus transaksi dengan pengaman jumlah baris); dijalankan pemelihara setelah merge, bukan oleh CI.

Lihat [CHANGELOG](CHANGELOG.md) dan [laporan implementasi](docs/v6/) untuk riwayat serta batas pengujian. Pembaruan dokumentasi ini tidak memasang migrasi, membuat akun, atau menguji jawaban AI produksi.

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
