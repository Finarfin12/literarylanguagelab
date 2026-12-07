# Review independen — A1 batch04, draft v3

Reviewer: Astraiya
Tanggal: 2026-12-07 (Asia/Jakarta)
Penulis konten: Sonnettia
Artefak: `hasil/core-a1-batch04-qa/draft-v3.json`
SHA-256 terverifikasi: `26bce4b3a0ef015ae639c84a7935705a3df946e218c7ad809f3559c6becc9a9a`
Baseline yang dinyatakan draft: `9c9c656cfa8142a7d4e943b1ac2aaf8325b5e9ec`; v0.5.14 menurut PRD, tidak diperiksa melalui Git.

**Keputusan konten: PASS — 25 pass, 0 revise. Tidak ada revisi wajib.** Persetujuan ini hanya untuk isi draft pada hash tersebut, satu sense pembelajaran per word. Ini bukan keputusan publikasi atau bukti bahwa implementasi/SQL sudah lulus.

## Metode dan struktur

Membaca sendiri seluruh entri JSON dan spek `33-Kosakata-A1-Batch04/01-PRD.md` sampai `05-Adendum-EN-most-back.md`. Penilaian awal seluruh entri dilakukan sebelum membaca laporan Terriya v3; laporan tersebut dibaca sesudahnya untuk pembandingan. Sense, fungsi POS dalam contoh, ID, EN, konstruksi, dan batas forms dinilai per entri.

Hash diperiksa memakai `Get-FileHash -Algorithm SHA256`. Pemeriksaan PowerShell `ConvertFrom-Json` menghasilkan 25 entri, 25 word unik, band 76–100 berurutan, urutan sama dengan PRD/snapshot, tanpa arti/contoh/POS kosong.

Snapshot pembanding ditemukan di `hasil/core-a1-batch04-qa/production-baseline-readonly.json`. Perbandingan per word menghasilkan **0 mismatch** untuk semua expected fields, band, cefr_estimate, forms, theme, serta definition_en pada preserve. Proposed EN hanya pada most/right/back/even, sesuai empat pengecualian; EN21 lainnya cocok snapshot. Ini perbandingan berkas lokal, bukan SELECT terbaru atau verifikasi asal snapshot. Folder prep dengan pola nama batch sebelumnya tidak ada; tidak diperlukan setelah snapshot pembanding ditemukan.

## Keputusan per word

| rank | word | pass/revise | alasan |
|---:|---|---|---|
| 76 | want | pass | `want a glass of water` menyatakan keinginan memperoleh sesuatu, sesuai verb dan ID menginginkan. Tidak mengaburkan want dengan kewajiban/kebutuhan. |
| 77 | give | pass | `give my sister a red pencil` konstruksi dua objek yang sah: penerima lalu benda pemberian. ID menyerahkan dan EN hand over/present sejalan. Simple present dapat dipakai dalam narasi/contoh kebiasaan; tidak ada kesalahan bentuk. |
| 78 | first | pass | First menerangkan lesson sebagai urutan paling awal; my menggantikan kebutuhan the dalam frasa ini. Label adjective diterima dalam taksonomi pembelajaran sesuai PRD, meskipun ada kerangka yang menyebut ordinal numeral. |
| 79 | new | pass | ID kini menyatakan belum lama dibuat/dibangun dan selaras dengan EN recently built/made. New menerangkan house sebagai adjective. Kalimat juga bisa bermakna rumah yang baru bagi penghuninya dalam konteks lain, tetapi gloss yang dipilih mengarahkan pembacaan rumah baru dibangun; bukan pertentangan. |
| 80 | way | pass | `a way to open this box` menyatakan satu cara membuka kotak, bukan jalan fisik. Noun tunggal memiliki artikel a; ID/EN dan konstruksi infinitif cocok. |
| 81 | find | pass | Contoh secara eksplisit menyebut look for lalu find, sehingga hubungan pencarian dan hasilnya jelas. Them merujuk keys jamak, under the chair memberi lokasi. Simple present sah sebagai narasi singkat meskipun bukan satu-satunya pilihan tense. |
| 82 | over | pass | Lampu menggantung lebih tinggi dari meja; over mengambil NP the table sebagai komplemen preposition. Arti di atas sesuai sense above, tidak memaksakan semua sense EN across/more than. Tidak menyiratkan lampu menyentuh meja. |
| 83 | any | pass | `choose any book on this shelf` memberikan kebebasan memilih satu buku mana pun dalam kelompok yang jelas. Any langsung menentukan book tunggal, sehingga determiner dan ID pilihan tepat; tidak salah memakai aturan any negatif untuk semua konteks. |
| 84 | after | pass | After diikuti nomina lunch untuk urutan waktu, bukan klausa; preposition dan sesudah sesuai. Arti lebih lambat dipahami sebagai waktu lebih kemudian, bukan kecepatan melakukan kegiatan. |
| 85 | day | pass | `twenty-four hours in a day` sesuai periode 24 jam yang dipilih, bukan hanya waktu terang/siang. Noun singular dengan a dan persesuaian there are untuk hours benar. |
| 86 | where | pass | Where menanyakan lokasi bag dalam pertanyaan dengan is. Adverb interogatif dan di mana tepat; tidak dicampur relative where atau arah asal. |
| 87 | thing | pass | Pertanyaan nama benda diikuti alasan tidak ingat nama memberi konteks eksplisit untuk EN baseline. Thing noun ditentukan that, dan its merujuk benda yang sama; dua kalimat membantu sense sempit. |
| 88 | most | pass | Most langsung menentukan children dengan kelompok acuan in my class. ID lebih dari separuh dan EN baru `the greater part of a group or amount` cocok untuk mayoritas, bukan harus hampir semua. Tidak memakai the most/superlatif atau mengganti proporsi dengan jumlah terbesar antarkelompok. |
| 89 | should | pass | `should rest if you are tired` saran yang masuk akal, sesuai sebaiknya dan modal verb. Rest bentuk dasar setelah should; klausa if memberi kondisi saran, bukan mengubahnya menjadi kewajiban mutlak. |
| 90 | need | pass | `Plants need water to live` menunjukkan kebutuhan penting bagi kehidupan, sesuai require pada EN dan ID membutuhkan. Need verba utama dengan objek water dan tujuan to live, bukan semi-modal need atau noun kebutuhan. |
| 91 | much | pass | Much menentukan milk yang tidak dapat dihitung dalam pembacaan ini. Konteks negatif not much alami dan berarti tidak banyak, bukan tidak ada; ID entri tetap banyak karena negasi berasal dari not. Persesuaian is tepat. |
| 92 | right | pass | Right menerangkan shoe sebagai adjective sisi kanan. EN baru opposite to the left dan ID berlawanan dengan kiri cocok; tidak mengandalkan tangan yang dipakai menulis atau mengajarkan arti benar. |
| 93 | how | pass | `How do you open this box?` menanyakan cara, dengan do dan open bentuk dasar yang benar. Adverb interogatif, bagaimana, dan EN in what way selaras. |
| 94 | back | pass | `put the book back on the shelf` meminta pengembalian buku ke lokasi sebelumnya. ID kembali dan EN baru `returning to an earlier place or position` selaras. Back adverb pengembalian, bukan noun punggung atau arah ke belakang semata. |
| 95 | mean | pass | Pertanyaan tentang arti word memakai does dan mean bentuk dasar dengan benar. ID berarti, verb, dan EN meaning/value selaras; tidak tercampur mean sebagai adjective jahat/pelit atau nilai rata-rata. |
| 96 | even | pass | `Even our little cat can open this door` menempatkan fokus pada kucing kecil sebagai pelaku yang tidak disangka mampu. Bahkan dan EN surprising/unexpected cocok; bukan sekadar also/too atau adjective rata/genap. Kejadian kucing membuka pintu masuk akal sebagai contoh. |
| 97 | may | pass | `may rain this afternoon` menyatakan kemungkinan cuaca pada waktu mendatang, bukan izin. Modal diikuti rain bentuk dasar; ID mungkin dan EN possible sejalan, tanpa mengada-adakan persentase peluang. |
| 98 | here | pass | `Sit here next to me` menunjukkan tempat di dekat pembicara, sesuai di sini dan adverb. Here dapat melengkapi imperative sit tanpa preposition tambahan. |
| 99 | many | pass | Many langsung menentukan books jamak dapat dihitung; are sesuai books. Arti banyak cocok EN large number. Pemakaian many dalam kalimat positif ini gramatikal dan wajar meski a lot of juga lazim. |
| 100 | such | pass | Small dogs pada kalimat pertama memberi jenis acuan eksplisit; such dogs pada kalimat kedua berarti anjing seperti itu. Determiner sebelum plural noun tepat tanpa a; bukan such a sebelum singular atau such as untuk memberi contoh. Ragam agak lebih tertulis tetap wajar dan dapat dipahami. |

## Konsistensi dan saran opsional

Semua contoh gramatikal, masuk akal, dan cukup singkat untuk sense yang dituju. Dua kalimat pada thing/such memberi rujukan yang diperlukan. Bentuk ID menjelaskan fungsi function words tanpa memaksakan padanan satu kata. Penilaian kemudahan untuk pemula adalah penilaian editorial, bukan validasi CEFR setiap kata dan konstruksi.

Pemisahan kuantitas terjaga: any untuk kebebasan pilihan, most untuk proporsi mayoritas, much untuk jumlah tak terhitung, many untuk jumlah terhitung. Most lebih dari separuh tidak sama dengan klaim hampir semua. Penjelasan new telah dipersempit ke umur benda yang belum lama dibuat, bukan sekadar baru dimiliki.

Should memberi saran, may kemungkinan; keduanya memakai verba dasar. Right tidak membawa asumsi tangan menulis. Even memuat unsur ketakterdugaan yang sebelumnya tidak tersampaikan oleh EN too. Back memuat pengembalian ke tempat semula, bukan sekadar posisi belakang.

Saran kecil yang **tidak menghalangi kelulusan**: pada after, frasa ID “lebih lambat daripada waktu atau kegiatan” bisa diperhalus menjadi “pada waktu setelah waktu atau kegiatan yang disebutkan” agar tidak diasosiasikan dengan lambatnya gerak. Kata sesudah dan contoh yang ada sudah menjelaskan makna dengan benar. Tidak ada permintaan revisi wajib atau perubahan draft oleh reviewer.

Forms existing tetap tidak digeneralisasi sebagai bentuk satu sense: rights/righted/righting, backs/backed/backing, evens/evened, meaner/meanest, findings, serta wanna/shoulda tidak mendapat pengesahan sebagai infleksi dari sense yang disetujui. Penilaian POS adalah pada contoh dan sense terpilih, bukan semua homograf atau forms.

## Persetujuan dan batas penerapan

Adendum `05-Adendum-EN-most-back.md` yang dibaca secara eksplisit berstatus **DISETUJUI** dengan jawaban pengguna “Setuju, perbaiki”, dan menyatakan empat pengecualian EN right/even/most/back. Draft memenuhi redaksi most/back yang ditetapkan. Handoff Sonnettia juga menyampaikan persetujuan melalui Cloud `6552ad8d`; pesan pengguna asli tidak diambil atau diverifikasi langsung dalam review ini. Yang terverifikasi adalah isi dokumen adendum, bukan provenance persetujuan di luar dokumen.

Adendum mengesampingkan batas dua EN/EN23 pada dokumen01–04. Implementasi harus memakai empat EN/EN21 sesuai keputusan final, termasuk guard expected values dan reverse; review ini tidak menguji generator, SQL, maupun otorisasi penerapan.

Laporan Terriya v3 menyebut hash sama dan 25 pass. Draft tetap draft-review-only dan seluruh field review masih pending; tidak diubah diam-diam. Bukti review perlu dikaitkan pada gerbang implementasi oleh pelaksana. Kelulusan dua reviewer konten tidak menggantikan QA/PR dan keputusan publikasi koordinator.

## Rujukan pemeriksaan terarah

Diperiksa 2026-12-07 melalui isi hasil pencarian yang terbaca. Tidak mengklaim halaman penuh Cambridge berhasil dibuka: pembukaan most/such/any melalui alat web gagal. Penilaian seluruh contoh tetap editorial; rujukan berikut mendukung titik tertentu saja.

- [Cambridge — Most, the most, mostly](https://dictionary.cambridge.org/grammar/british-grammar/most-the-most-mostly): membedakan most + noun bermakna mayoritas dari the most untuk superlatif. Mendukung arti proporsi rank88.
- [Cambridge — Any](https://dictionary.cambridge.org/dictionary/english/any): sense NOT IMPORTANT WHICH mendukung pilihan tanpa menentukan buku yang mana; label determiner/pronoun tersedia. Label CEFR sumber tidak dipakai untuk mensertifikasi band aplikasi.
- [Cambridge — Back](https://dictionary.cambridge.org/grammar/british-grammar/back): mencakup pengembalian ke titik awal sebelumnya; mendukung analisis rank94.
- [British Council — Much and many](https://learnenglishkids.britishcouncil.org/grammar-vocabulary/grammar-practice/much-many): mendukung pembedaan benda terhitung/tak terhitung dan penggunaan much dalam kalimat negatif. Ini bukan larangan gramatikal menyeluruh atas many positif.
- [British Council — Suggestions and obligations](https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/suggestions-obligations): bagian Suggestions mendukung should untuk saran, berbeda dari kewajiban mutlak.

Such sebagai rujukan jenis sebelumnya dan may sebagai kemungkinan dinilai langsung dari konstruksi/contoh; tidak mengklaim cuplikan sumber Such yang hanya membahas penekanan sebagai bukti khusus makna anaforis tersebut.

## Atribusi, pemeriksaan yang tidak dilakukan, dan perubahan berkas

Metadata mencatat NGSL 1.2, Browne/Culligan/Phillips, URL, CC BY-SA 4.0, dan adaptasi orisinal Sonnettia. Pernyataan orisinalitas tidak diuji melalui audit kemiripan menyeluruh; lisensi tidak diaudit legal secara independen. Band A1 aplikasi bukan CEFR empiris/tervalidasi.

Tidak membaca/mengubah kode repo atau DB, tidak menjalankan SQL/import/publikasi, tidak menguji UI/Lab/SRS, dan tidak memeriksa baseline produksi terbaru atau batch01–03. Tidak memakai login/akun/takeover/email/AI berbayar tambahan. Perbandingan baseline hanya terhadap snapshot lokal yang disebut di atas.

Hanya laporan `review-astraiya-v3.md` ini dibuat; draft, laporan Terriya, baseline dan spek tidak diubah. Tidak membuat berkas sementara.

**Kesimpulan: PASS 25/25 untuk konten draft v3 pada hash yang ditinjau; 0 revisi wajib. Implementasi, QA dan publikasi tetap gerbang terpisah.**
