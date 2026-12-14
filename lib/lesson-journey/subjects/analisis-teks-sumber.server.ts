import "server-only";
import type { AuthoredLesson } from "./authoring.server";
export const lessons:Record<string,AuthoredLesson>={
"analisis-teks-sumber-1-tujuan-pembaca-dan-pemesan":{
 situation:"Kamu menerima brosur museum untuk keluarga dan naskah arsip dari kurator. Sebelum menerjemahkan, tentukan kebutuhan pembaca dan batas tugas pada masing-masing brief.",
 after:["pembaca-sasaran","tujuan-mengubah-strategi"],
 checks:[
 ["Brosur museum ditujukan untuk anak usia sepuluh tahun. Informasi brief mana paling membantu memilih tingkat penjelasan istilah?","Pengetahuan awal dan usia pembaca.","Warna favorit penerjemah.","Jumlah huruf pada nama kurator.","Pengetahuan awal dan usia pembaca menentukan kebutuhan penjelasan. Preferensi pribadi penerjemah atau panjang nama tidak menggantikan analisis pembaca."],
 ["Pemesan mengganti tujuan brosur menjadi lampiran resmi koleksi. Tindakan pertama yang paling tepat?","Klarifikasi ulang tujuan dan syarat, lalu sesuaikan strategi.","Pertahankan gaya anak-anak tanpa memeriksa brief.","Hilangkan istilah koleksi yang sulit agar cepat selesai.","Perubahan penggunaan mengubah prioritas terjemahan. Lampiran resmi membutuhkan ketepatan istilah dan batas penyesuaian yang disepakati, bukan penghilangan informasi."],
 ["Praktik akhir: brosur untuk keluarga harus mudah dipahami. Klien meminta tanggal penutupan museum dihapus agar terlihat selalu buka. Apa keputusan etis?","Sampaikan keberatan karena penghilangan itu menyesatkan pembaca.","Hapus tanggal karena tujuan promosi membenarkan semua perubahan.","Ganti tanggal dengan tanggal yang lebih menarik.","Tujuan dan brief memandu strategi tetapi tidak membenarkan informasi menyesatkan. Tanggal penutupan mempengaruhi tindakan pembaca dan perlu dijaga atau diklarifikasi."]],
 reviewNote:"Pilihan strategi bergantung brief. Tidak menganggap hanya satu terjemahan kata-per-kata sah; soal akhir menguji penghilangan fakta, bukan selera gaya."
},
"analisis-teks-sumber-2-jenis-teks-dan-register":{
 situation:"Kamu membandingkan label keselamatan, puisi, dan surat permohonan sebelum memilih bahasa terjemahan. Pisahkan fungsi teks dari hubungan penulis dan pembaca.",
 after:["tiga-jenis-teks-menurut-fungsi","register-bidang-hubungan-dan-sarana"],
 checks:[
 ["Label pintu laboratorium berbunyi 'Wear eye protection before entering.' Fungsi dominannya?","Operatif: mengarahkan tindakan pembaca.","Ekspresif: terutama mengejar keindahan larik.","Informatif murni: tidak mengarahkan tindakan apa pun.","Perintah mengenakan pelindung bertujuan menghasilkan tindakan keselamatan. Label tetap membawa informasi, tetapi fungsi dominannya mengarahkan tindakan."],
 ["Dua dokter membahas hasil riset dalam artikel jurnal. Analisis field, tenor, mode yang sesuai?","Bidang medis; hubungan antarahli; sarana tulisan ilmiah.","Bidang keluarga; hubungan orang tua-anak; sarana percakapan.","Bidang medis; hubungan selalu akrab; sarana pasti subtitle.","Field menunjuk bidang medis, tenor hubungan antarahli, dan mode tulisan ilmiah. Bidang yang sama tidak otomatis menentukan keakraban atau medium."],
 ["Praktik akhir: surat permohonan resmi memakai 'Yours faithfully'. Strategi penutup Indonesia paling sesuai genre?","Memakai konvensi penutup resmi, misalnya 'Hormat saya'.","Menerjemahkan setiap kata menjadi 'Setia Anda'.","Menutup dengan slang akrab tanpa dasar hubungan.","Konvensi genre sasaran dapat berbeda bentuk dari sumber. Hormat saya menjaga fungsi penutup resmi; terjemahan harfiah dan slang mengubah kewajaran atau hubungan."]],
 reviewNote:"Fungsi dominan tidak meniadakan fungsi campuran. Analisis register dibatasi situasi yang dinyatakan, tidak menebak identitas penutur."
},
"analisis-teks-sumber-3-kohesi-dan-struktur-argumen":{
 situation:"Kamu meninjau berita tentang kebun kota. Pastikan rujukan kata ganti dan hubungan bukti tidak berubah saat kalimat disusun ulang.",
 after:["alat-kohesi","struktur-argumen"],
 checks:[
 ["'The council opened a garden. It attracts visitors.' Dalam konteks ini, it paling wajar merujuk pada apa?","Kebun yang baru dibuka.","Pengunjung yang belum disebut sebagai benda tunggal.","Setiap anggota dewan secara terpisah.","Garden adalah benda tunggal yang dapat menarik pengunjung. Menyebut 'kebun itu' dalam terjemahan memperjelas rujukan tanpa menambah fakta."],
 ["'Kebun perlu diperluas karena antrean panjang. Catatan tiket menunjukkan 300 pengunjung ditolak kemarin.' Bagian terakhir berperan sebagai apa?","Bukti untuk alasan keterbatasan kapasitas.","Bantahan bahwa antrean tidak pernah ada.","Kata ganti yang menggantikan kata kebun.","Angka penolakan merupakan bukti yang mendukung alasan kapasitas, bukan bantahan atau alat rujukan. Peta argumen menjaga peran data saat diterjemahkan."],
 ["Praktik akhir: 'Attendance increased. However, maintenance costs doubled.' Hubungan mana harus dipertahankan?","Pertentangan antara kenaikan kunjungan dan kenaikan biaya.","Sebab pasti: kunjungan terbukti satu-satunya penyebab biaya.","Urutan waktu saja tanpa hubungan penilaian.","However menandai pertentangan. Kalimat ini tidak membuktikan hubungan sebab tunggal; menerjemahkannya sebagai 'oleh karena itu' menambahkan klaim kausal."]],
 reviewNote:"Rujukan dinilai dalam dua kalimat yang diberikan; soal however tidak menganggap korelasi sebagai sebab."
},
"analisis-teks-sumber-4-nada-idiom-dan-bahasa-kiasan":{
 situation:"Kamu menerjemahkan catatan relawan yang hangat tetapi sesekali ironis. Cari maksud dan nada sebelum memilih padanan ungkapan.",
 after:["idiom","metafora-simile-dan-ironi"],
 checks:[
 ["Dalam obrolan relawan, 'That puzzle was a piece of cake' merujuk pada soal yang mudah. Padanan makna paling tepat?","Teka-teki itu mudah sekali.","Teka-teki itu sepotong kue yang bisa dimakan.","Teka-teki itu tidak mungkin diselesaikan.","Konteks menyatakan kemudahan; piece of cake berfungsi idiom, bukan makanan. Parafrasa makna menjaga isi tanpa memaksakan citra literal."],
 ["'Perfect timing!' kata relawan saat busnya baru saja pergi meninggalkannya. Bacaan nada yang didukung situasi?","Ironis: pujian bentuknya bertentangan dengan kejadian.","Pujian tulus atas keberhasilan menaiki bus.","Pernyataan ilmiah tentang jadwal bus.","Kontras pujian dengan kehilangan bus menjadi petunjuk ironi. Membaca kata tanpa situasinya menghilangkan sikap pembicara."],
 ["Praktik akhir: 'The plan may help' muncul dalam catatan hati-hati. Mana terjemahan paling menjaga tingkat kepastiannya?","Rencana itu mungkin membantu.","Rencana itu pasti menyelesaikan semua masalah.","Rencana itu mustahil membantu.","May menyatakan kemungkinan, bukan kepastian atau kemustahilan. Nada hati-hati dijaga dengan 'mungkin' tanpa menambah klaim keberhasilan total."]],
 reviewNote:"Padanan idiom bisa lebih dari satu; hanya satu opsi menjaga makna yang eksplisit. Ironi diberi konteks cukup agar bukan tebakan."
},
"analisis-teks-sumber-5-lembar-analisis-dan-rencana":{
 situation:"Kamu menyiapkan terjemahan sambutan sekolah untuk dibacakan. Susun catatan masalah, keputusan istilah, dan waktu pemeriksaan sebelum mulai.",
 after:["mengelompokkan-masalah","rencana-kerja"],
 checks:[
 ["Lembar analisis menandai satu kalimat dengan tiga klausa yang sulit diikuti. Kategori masalah utamanya?","Struktural: hubungan bagian kalimat perlu dibedah.","Teknis saja: jumlah halaman pasti salah.","Budaya saja: semua klausa merupakan idiom.","Kalimat berlapis menuntut analisis struktur. Masalah format dan rujukan budaya mungkin ada, tetapi tidak dibuktikan oleh jumlah klausa saja."],
 ["Sambutan akan dibacakan, bukan hanya dicetak. Langkah pemeriksaan mana paling relevan ditambahkan?","Menyisihkan waktu membaca keras untuk memeriksa alur lisan.","Menghapus seluruh istilah yang tidak muat satu baris.","Melewatkan revisi karena pembaca tidak melihat ejaan.","Mode lisan membuat keterbacaan saat diucapkan penting. Membaca keras melengkapi, bukan mengganti, pemeriksaan makna dan istilah."],
 ["Praktik akhir: istilah yang sama muncul sepuluh kali dan kamu mengubah padanannya setelah riset. Tindakan yang paling dapat ditelusuri?","Perbarui glosarium dan periksa seluruh kemunculan dengan alasan keputusan.","Ubah satu kemunculan tanpa mencatatnya.","Pakai sepuluh padanan berbeda agar tidak berulang.","Glosarium menyimpan keputusan istilah dan alasan. Pemeriksaan semua kemunculan menjaga konsistensi, sementara perubahan tersembunyi atau variasi tanpa alasan mengaburkan konsep."]],
 reviewNote:"Tidak mewajibkan satu urutan kerja universal; menilai kecocokan medium dan keterlacakan keputusan."
}
};
