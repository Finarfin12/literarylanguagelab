# Audit sumber — Bahasa Indonesia untuk Penerjemah

## Revisi setelah QA

Artikel Ranah dipertahankan hanya pada pelajaran 02 untuk pembahasan imbuhan dan kesepadanan frasa verbal. Pada pelajaran 01 diganti buku Panduan Pustaka tentang kalimat efektif, pada 05 diganti pedoman penyuntingan Badan Bahasa yang cakupannya khusus cerita anak; pada 04 dihapus karena dua sumber yang lain sudah langsung membahas pilihan kata. Rentang halaman Ranah dan rujukan EYD butir 9 dikoreksi. Buku Mustakim mendukung perubahan bentuk ber-, ter-, dan -kan, tetapi tidak seluruh klaim maknanya. Lembar menunggu QA ulang.

URL artikel Ranah diperbarui ke host kementerian baru pada 2026-12-06; respons HTTP 200 dan unduhan PDF diterima. Pemeriksaan substansi merujuk bacaan artikel sebelumnya.

Salinan materi commit `64af320`; semua sumber usulan dibuka dan dibaca pada 2026-12-06 tanpa akun. Lembar siap QA, belum diterapkan. Pemeriksaan `ok` dibatasi bagian pada note; klaim yang belum bersumber tetap tercantum di bawah, sehingga `ok` bukan sertifikat seluruh isi pelajaran. Terbitan Badan Bahasa dan jurnal ilmiahnya = A; Wikipedia = C. Tidak ada materi sumber atau repo yang diubah.

## Ringkasan

| Berkas | Sebelum A/B/C | Usulan A/B/C | Temuan koreksi |
|---|---:|---:|---:|
| 01 Kalimat efektif | 0/0/3 | 2/0/0 | 0 |
| 02 Afiksasi | 0/0/3 | 2/0/0 | 0 |
| 03 Ejaan dan tanda baca | 0/0/3 | 5/0/0 | 5 |
| 04 Pilihan kata | 0/0/3 | 2/0/0 | 0 |
| 05 Menyunting | 0/0/3 | 2/0/0 | 0 |
| _subject | 0/0/5 | 2/0/0 | 0 |
| **Total kemunculan** | **0/0/20** | **15/0/0** | **5** |

Hitungan per kemunculan, bukan judul unik. Sumber lama C tidak dipertahankan; usulan minimal dua sumber A per berkas. Note disimpan terpisah per sumber karena format frontmatter tiga kolom tidak menyertakan note. Pada penerapan S6–S7, parser resmi hanya membawa title/url/status; note tetap di laporan audit ini agar berkas dan DB tidak berbeda. Penilaian terjemahan perlu mempertimbangkan konteks; rujukan artikel bukan bukti bahwa semua contoh terjemahan sudah benar.

## 01 — Kalimat efektif

| Sumber lama | Keputusan | Alasan |
|---|---|---|
| Kalimat efektif — https://id.wikipedia.org/wiki/Kalimat_efektif | Ganti | C; diganti uraian Badan Bahasa tentang ciri kalimat efektif. |
| Bahasa Indonesia — https://id.wikipedia.org/wiki/Bahasa_Indonesia | Hapus | C dan terlalu umum. |
| Indonesian language — https://en.wikipedia.org/wiki/Indonesian_language | Hapus | C dan tidak khusus terhadap klaim. |

```yaml
sources:
- Kalimat - Seri Penyuluhan Bahasa Indonesia | https://repositori.kemendikdasmen.go.id/32804/1/Buku_Seri_Penyuluhan_2019_Kalimat.pdf | ok
- Panduan Pustaka - Kalimat Efektif Bahasa Indonesia | https://repositori.kemendikdasmen.go.id/27298/2/KALIMAT%20EFEKTIF%20BAHASA%20INDONESIA.pdf | ok
```

**Note per sumber:**
- Kalimat: Sry Satriya Tjatur Wisnu Sasangka, Badan Pengembangan Bahasa dan Perbukuan, edisi revisi 2019, bab 3, hlm. 63–64 dan 85; ciri, kejelasan dan kehematan.
- Panduan Pustaka - Kalimat Efektif Bahasa Indonesia: Udiati Widiastuti, Pusat Pembinaan dan Pengembangan Bahasa, 1995, hlm. 10 dan 75; kesatuan, kepaduan, kehematan dan kejelasan dalam uraian buku yang dirangkum.

**Temuan koreksi:** tidak ditemukan pertentangan yang sudah diverifikasi pada klaim yang diperiksa. **Belum bersumber:** generalisasi penyebab utama terjemahan buruk, frekuensi pengulangan kata ganti dan kebiasaan penghubung dalam percakapan. Contoh perbaikan ambigu yang menghapus kata *mahasiswa* perlu diperiksa terhadap makna asal; sumber di atas tidak membenarkan hilangnya informasi.

## 02 — Afiksasi

| Sumber lama | Keputusan | Alasan |
|---|---|---|
| Afiks — https://id.wikipedia.org/wiki/Afiks | Ganti | C; diganti terbitan Badan Bahasa yang membahas bentuk kata. |
| Bahasa Indonesia — https://id.wikipedia.org/wiki/Bahasa_Indonesia | Hapus | C dan umum. |
| Indonesian language — https://en.wikipedia.org/wiki/Indonesian_language | Hapus | C dan umum. |

```yaml
sources:
- Bentuk dan Pilihan Kata - Seri Penyuluhan Bahasa Indonesia | https://repositori.kemendikdasmen.go.id/32802/1/Buku_Seri_Penyuluhan_2019_Bentuk_dan_Pilihan_Kata.pdf | ok
- Penerjemahan Frasa Verbal dari Bahasa Inggris ke Bahasa Indonesia | https://ojs.badanbahasa.kemendikdasmen.go.id/jurnal/index.php/jurnal_ranah/article/download/862/1198 | ok
```

**Note per sumber:**
- Bentuk dan Pilihan Kata: Mustakim, Badan Pengembangan Bahasa dan Perbukuan, edisi revisi 2019, perubahan meng-/peng- hlm. 14–16, ber-/ter- hlm. 17–19, serta bentuk -kan hlm. 30–31; ini mendukung bentuk, bukan semua fungsi makna.
- Penerjemahan Frasa Verbal: Engliana dan Miranti, Ranah 9(1), 2020, pembahasan hlm. 65–67; pemilihan imbuhan memengaruhi makna terjemahan.

**Temuan koreksi:** tidak ditemukan pertentangan yang sudah diverifikasi. **Belum bersumber:** fungsi makna tiap contoh -kan/-i dan ber-/ter-, serta generalisasi akhiran Inggris *-ize/-ify/-en*. Buku membahas pengecualian gugus /pr/ pada *memproduksi*; keterangan pelajaran bahwa bunyi dipertahankan “agar kata asalnya tetap dikenali” memerlukan sumber tersendiri dan tidak disimpulkan dari buku tersebut.

## 03 — Ejaan, huruf kapital, dan tanda baca

| Sumber lama | Keputusan | Alasan |
|---|---|---|
| Ejaan yang Disempurnakan — https://id.wikipedia.org/wiki/Ejaan_Bahasa_Indonesia_yang_Disempurnakan | Ganti | C; ganti kaidah primer EYD V. |
| Bahasa Indonesia — https://id.wikipedia.org/wiki/Bahasa_Indonesia | Hapus | C dan terlalu umum. |
| Indonesian language — https://en.wikipedia.org/wiki/Indonesian_language | Hapus | C dan terlalu umum. |

```yaml
sources:
- EYD V - Huruf Kapital | https://ejaan.kemendikdasmen.go.id/eyd/penggunaan-huruf/huruf-kapital/ | ok
- EYD V - Tanda Koma | https://ejaan.kemendikdasmen.go.id/eyd/penggunaan-tanda-baca/tanda-koma/ | ok
- EYD V - Angka dan Bilangan | https://ejaan.kemendikdasmen.go.id/eyd/penulisan-kata/angka-dan-bilangan/ | ok
- EYD V - Huruf Miring | https://ejaan.kemendikdasmen.go.id/eyd/penggunaan-huruf/huruf-miring/ | ok
- EYD V - Kata Depan | https://ejaan.kemendikdasmen.go.id/eyd/penulisan-kata/kata-depan/ | ok
```

**Note per sumber:**
- EYD V - Huruf Kapital: butir 10 dan 21, jabatan sebagai pengganti nama dan unsur judul.
- EYD V - Tanda Koma: butir 1, koma dalam perincian, dengan contoh sebelum *dan*.
- EYD V - Angka dan Bilangan: butir 2–3, bilangan satu kata dan angka untuk ukuran.
- EYD V - Huruf Miring: butir 1 dan 3, judul karya dan ungkapan bahasa asing.
- EYD V - Kata Depan: aturan penulisan terpisah *di*, *ke*, dan *dari*.

**Temuan 1 — kapital judul.** Bagian “Huruf kapital”: “bila judul diterjemahkan, hanya huruf pertama dan nama diri yang berkapital”. EYD V butir 21 menyatakan “huruf pertama setiap kata” pada judul dengan pengecualian kata tugas yang tidak di awal. Usul: terapkan kaidah ini pada judul buku, artikel, dan karangan sebagaimana lingkup EYD.

**Temuan 2 — koma perincian.** Bagian “Koma”: “Bahasa Indonesia tidak memakai koma sebelum dan”, lalu memberikan dua bentuk. EYD V butir 1 memberi contoh “Buku, majalah, dan jurnal”. Usul: untuk perincian tiga unsur sesuai EYD, gunakan koma antarelemen termasuk sebelum *dan*; jangan menyatakan keduanya sekadar pilihan penerbit.

**Temuan 3 — bilangan.** Bagian “Angka dan bilangan”: “Bilangan satu sampai sepuluh biasanya ditulis dengan huruf”. EYD V butir 2 menggunakan kriteria “dapat dinyatakan dengan satu kata”, kecuali perincian berurutan; butir 3 memakai angka untuk ukuran, termasuk waktu. Usul: pakai kaidah satu kata dan sebutkan pengecualian, bukan batas 1–10 mutlak.

**Temuan 4 — huruf miring.** Bagian “Huruf miring”: kata asing dimiringkan “saat pertama kali muncul” lalu boleh tidak dimiringkan. EYD V butir 3 menyatakan huruf miring digunakan untuk “kata atau ungkapan dalam bahasa daerah atau bahasa asing”; tidak membatasi pemakaian pertama, dengan pengecualian nama diri dan ketentuan naskah tertentu. Usul: ikuti kaidah pada setiap kemunculan yang masih berupa ungkapan asing dan jelaskan pengecualiannya.

**Temuan 5 — jabatan.** Bagian “Huruf kapital”: “presiden berkata ... bila tanpa nama, huruf kecil”. EYD V butir 9 mengatur sapaan dan butir 10 juga mengatur kapital untuk nama jabatan yang “digunakan sebagai pengganti nama orang” atau nama instansi/tempat. Usul: bedakan sebutan umum dari jabatan yang menggantikan nama; tentukan kapitalisasi contoh berdasarkan konteks.

**Belum bersumber:** nama kapal sebagai kategori huruf miring, aturan rinci tanda petik, titik dua, tanda hubung dan seluruh unsur serapan; pemeriksaan lebih lanjut pada halaman EYD masing-masing diperlukan. Buku ini membahas kaidah, bukan semua klaim frekuensi kesalahan penerjemah.

## 04 — Pilihan kata baku dan wajar

| Sumber lama | Keputusan | Alasan |
|---|---|---|
| Bahasa Indonesia — https://id.wikipedia.org/wiki/Bahasa_Indonesia | Ganti | C; ganti buku rujukan pilihan kata. |
| Indonesian language — https://en.wikipedia.org/wiki/Indonesian_language | Hapus | C dan terlalu umum. |
| Kalimat efektif — https://id.wikipedia.org/wiki/Kalimat_efektif | Ganti | C; ganti buku pilihan kata dan entri kamus. |

```yaml
sources:
- Bentuk dan Pilihan Kata - Seri Penyuluhan Bahasa Indonesia | https://repositori.kemendikdasmen.go.id/32802/1/Buku_Seri_Penyuluhan_2019_Bentuk_dan_Pilihan_Kata.pdf | ok
- KBBI Daring - analisis | https://kbbi.kemendikdasmen.go.id/entri/analisis | ok
```

**Note per sumber:**
- Bentuk dan Pilihan Kata: Mustakim, edisi revisi 2019, bab 3, hlm. 39–42; pilihan kata, ketepatan dan nilai rasa.
- KBBI Daring - analisis: entri *analisis* menandai *analisa* sebagai bentuk tidak baku; entri lain dalam tabel belum diperiksa satu per satu.

**Temuan koreksi:** tidak ditemukan pertentangan yang sudah diverifikasi. **Belum bersumber:** status seluruh enam pasangan kata pada tabel selain *analisis*, frekuensi pasif dalam teks ilmiah dua bahasa, kata semu, dan klaim bahwa penambahan pelaku *kami* selalu menjaga makna. Subjek yang ditambahkan dapat mengubah siapa yang bertanggung jawab; perlu dinilai berdasarkan teks dan konteks, bukan dinyatakan aman tanpa syarat.

## 05 — Menyunting kalimat terjemahan

| Sumber lama | Keputusan | Alasan |
|---|---|---|
| Kalimat efektif — https://id.wikipedia.org/wiki/Kalimat_efektif | Ganti | C; ganti pembahasan kejelasan dan kehematan Badan Bahasa. |
| Ejaan yang Disempurnakan — https://id.wikipedia.org/wiki/Ejaan_Bahasa_Indonesia_yang_Disempurnakan | Hapus | C; kaidah EYD dibahas pada pelajaran 03. |
| Bahasa Indonesia — https://id.wikipedia.org/wiki/Bahasa_Indonesia | Ganti | C dan luas; ganti pedoman penyuntingan Badan Bahasa. |

```yaml
sources:
- Kalimat - Seri Penyuluhan Bahasa Indonesia | https://repositori.kemendikdasmen.go.id/32804/1/Buku_Seri_Penyuluhan_2019_Kalimat.pdf | ok
- Pedoman Penyuntingan Naskah Cerita Anak | https://repositori.kemendikdasmen.go.id/32809/1/Pedoman_Penyuntingan_Naskah_Cerita_Anak_Rev_09052024.pdf | ok
```

**Note per sumber:**
- Kalimat: Sasangka, edisi revisi 2019, bab 3, hlm. 63–64 dan 85; kejelasan dan kehematan sebagai ciri kalimat efektif.
- Pedoman Penyuntingan Naskah Cerita Anak: Untoro dkk., Badan Bahasa, 2023, hlm. 17–18; tahap penyuntingan memeriksa ejaan, bentuk kata, pilihan kata, kalimat, fakta, konsistensi dan gaya. Cakupan cerita anak, termasuk naskah terjemahan (hlm. 4 dan 8); tidak memuat urutan empat tahap pelajaran.

**Temuan koreksi:** tidak ditemukan pertentangan yang sudah diverifikasi. **Belum bersumber:** klaim “hampir semua penerjemah profesional” memisahkan tahap, keunggulan membaca keras-keras, dan urutan empat tahap sebagai praktik universal. Dua sumber ini mendukung aspek kejelasan serta pemeriksaan ejaan, diksi, dan konsistensi; keduanya tidak memverifikasi kesepadanan terjemahan ataupun urutan kerja empat tahap tersebut. Contoh *cannot ... unless* perlu memeriksa perbedaan ketidakmampuan dan larangan sesuai konteks.

## _subject — Bahasa Indonesia untuk Penerjemah

| Sumber lama | Keputusan | Alasan |
|---|---|---|
| Bahasa Indonesia — https://id.wikipedia.org/wiki/Bahasa_Indonesia | Hapus | C dan terlalu umum. |
| Ejaan yang Disempurnakan — https://id.wikipedia.org/wiki/Ejaan_Bahasa_Indonesia_yang_Disempurnakan | Ganti | C; tiap pelajaran merujuk EYD langsung. |
| Kalimat efektif — https://id.wikipedia.org/wiki/Kalimat_efektif | Ganti | C; ganti buku Badan Bahasa. |
| Afiks — https://id.wikipedia.org/wiki/Afiks | Ganti | C; ganti buku bentuk dan pilihan kata. |
| Indonesian language — https://en.wikipedia.org/wiki/Indonesian_language | Hapus | C dan terlalu umum. |

```yaml
sources:
- Kalimat - Seri Penyuluhan Bahasa Indonesia | https://repositori.kemendikdasmen.go.id/32804/1/Buku_Seri_Penyuluhan_2019_Kalimat.pdf | ok
- Bentuk dan Pilihan Kata - Seri Penyuluhan Bahasa Indonesia | https://repositori.kemendikdasmen.go.id/32802/1/Buku_Seri_Penyuluhan_2019_Bentuk_dan_Pilihan_Kata.pdf | ok
```

**Note per sumber:**
- Kalimat: Sasangka, 2019, bab 3, hlm. 63–64 dan 85; ciri dan kehematan kalimat.
- Bentuk dan Pilihan Kata: Mustakim, 2019, perubahan awalan hlm. 14–16 dan pemilihan kata hlm. 39–42.

**Temuan koreksi:** tidak ditemukan pertentangan pada deskripsi dan outcome yang diperiksa; kedua sumber hanya mendukung sebagian outcome. EYD dan kesepadanan terjemahan dirujuk lebih khusus di masing-masing pelajaran.

## Pemeriksaan dan hal yang belum dipastikan

- Klaim yang belum terdukung disebut per berkas di atas; khususnya tahapan penyuntingan, klaim frekuensi penerjemah, perbandingan bahasa, serta kesetiaan contoh terjemahan. Tidak ada klaim bahwa hasil ini menuntaskan QA isi atau menggantikan buku teks penerjemahan yang belum dibaca.
- Bagian buku dibaca pada halaman yang disebut, tidak seluruh buku. Pedoman penyuntingan membahas naskah cerita anak, bukan prosedur khusus penerjemahan. KBBI entri lain di tabel kata baku belum diperiksa. Lima temuan EYD harus ditinjau ulang pada soal/rangkuman terkait, karena audit tidak mengubah materi.
- Pemeriksaan struktur: enam blok, masing-masing paling sedikit dua sumber A; tidak ada Wikipedia atau sumber yang mensyaratkan login. Semua note per sumber di bawah 300 karakter. Enam blok YAML dan 15 entri diuji dengan parseSourceLines dari lib/study.ts; judul, URL, status, dan jumlah terbaca sesuai. Judul dan tautan perlu dibuka ulang pada QA.
