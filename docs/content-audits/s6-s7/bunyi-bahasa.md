# Audit sumber — Bunyi Bahasa

## Revisi setelah QA

- TKT PDF yang dilaporkan 404 beserta note-nya dihapus; pelajaran 01 masih mempunyai tiga sumber A/B.
- URL artikel JBIPA diganti ke host kementerian yang baru, sesuai pemeriksaan Astraiya. Rujukan Macmillan pada temuan pasangan minimal diganti ke Cambridge *choose* dan *shoe*; entri *shoe* tidak sendiri menampilkan bentuk jamak, sehingga pelafalan *shoes* tetap dicatat sebagai hal yang perlu verifikasi langsung.
- Note McCully diperjelas sesuai bagian cuplikan yang terbaca, Lorenz tetap dilabeli extract, dan sumber American English disebutkan. Evaluating speaking dipertahankan karena membahas tekanan dan intonasi dalam fungsi komunikasi, dengan cakupan terbatas pada note.
- Perlu pemeriksaan ulang bagian yang direvisi; klaim yang belum bersumber tetap dicatat.

Salinan materi commit `64af320`; tanggal buka dan baca sumber baru 2026-12-06. Lembar ini untuk QA, belum diterapkan. Sumber Bahasa Indonesia dan beberapa rincian tercantum sebagai perlu dicek; status pada sumber menunjuk isi yang betul-betul dicatat di note, bukan pengesahan semua isi pelajaran.

## Ringkasan

| Berkas | Sebelum A/B/C | Usulan A/B/C | Temuan koreksi |
|---|---:|---:|---:|
| 01 Fonetik, fonologi, fonem | 0/0/3 | 1/2/0 | 0 |
| 02 Konsonan Inggris | 0/0/3 | 3/2/0 | 2 |
| 03 Vokal dan diftong | 0/0/3 | 2/3/0 | 0 |
| 04 Tekanan dan ritme | 0/0/3 | 1/2/0 | 0 |
| 05 Intonasi dan sastra | 0/0/3 | 1/8/0 | 0 |
| _subject | 0/0/5 | 1/2/0 | 0 |
| **Total kemunculan** | **0/0/20** | **9/19/0** | **2** |

Jumlah per kemunculan pada berkas. Rujukan A meliputi bagan resmi IPA, cuplikan penerbit akademik, buku fonetik universitas, dan artikel jurnal Badan Bahasa; lainnya B. Tidak ada Wikipedia. Dua temuan koreksi terverifikasi dicatat pada pelajaran 02. Sumber yang belum mendukung klaim lintas bahasa diberi `perlu-cek` pada baris terkait sebagai penanda kesenjangan; isi Inggris yang disebut di note telah dibaca. Rincian semua soal belum diaudit. Note disediakan terpisah per sumber untuk objek basis data; tiap note maksimal 300 karakter.

## 01 — Fonetik, fonologi, dan fonem

| Sumber lama | Keputusan | Alasan |
|---|---|---|
| Phonetics — https://en.wikipedia.org/wiki/Phonetics | Ganti | C; perlu sumber pendidikan langsung dan sumber fonetik yang lebih terperinci. |
| Phonology — https://en.wikipedia.org/wiki/Phonology | Ganti | C; diganti penjelasan sistem bunyi dalam materi pelatihan. |
| Phoneme — https://en.wikipedia.org/wiki/Phoneme | Ganti | C; diganti penjelasan fonem dan alofon. |

```yaml
sources:
- Phonemes | https://www.teachingenglish.org.uk/professional-development/teachers/teaching-knowledge-database/n-p/phonemes | ok
- Allophone | https://www.teachingenglish.org.uk/professional-development/teachers/teaching-knowledge-database/c/allophone | ok
- The Sound Structure of English - An Introduction | https://assets.cambridge.org/97805216/15495/excerpt/9780521615495_excerpt.pdf | ok
```

**Note per sumber:**
- The Sound Structure of English - An Introduction: McCully, Cambridge UP; cuplikan Bab 1, hlm. 2–3 tulisan dan bunyi, §1.6 hlm. 10 eksperimen pin, nip dan spin; cuplikan berhenti pada hlm. 10 sebelum pembahasan spin lengkap.
- Phonemes: definisi dan contoh perubahan fonem mengubah kata; bagian Example dan In the classroom.
- Allophone: definisi variasi satu fonem dan contoh /l/ pada love dan wool.

**Temuan koreksi:** tidak ditemukan pertentangan pada klaim yang diperiksa. Perlu sumber tambahan untuk rincian fonetik fisik, pembahasan lengkap aspirasi *spin* setelah halaman 10 cuplikan, organ ucap, dan klaim sejarah “bahasa lebih tua sebagai bunyi daripada tulisan”; jangan anggap semuanya didukung PDF ini.

## 02 — Konsonan Inggris

| Sumber lama | Keputusan | Alasan |
|---|---|---|
| International Phonetic Alphabet — https://en.wikipedia.org/wiki/International_Phonetic_Alphabet | Ganti | C; ganti panduan simbol kamus dan latihan konsonan. |
| English phonology — https://en.wikipedia.org/wiki/English_phonology | Ganti | C; ganti rujukan pendidikan langsung. |
| Indonesian phonology — https://en.wikipedia.org/wiki/Indonesian_phonology | Hapus | C; diganti artikel jurnal yang memberi gambaran inventaris Indonesia, dengan batas studi disebut pada note. |

```yaml
sources:
- Pronunciation symbols | https://dictionary.cambridge.org/help/phonetics.html | perlu-cek
- Voiced and unvoiced consonants | https://www.teachingenglish.org.uk/teaching-resources/teaching-secondary/activities/beginner-a1/voiced-and-unvoiced-consonants | ok
- The International Phonetic Alphabet - revised to 2015 | https://www.internationalphoneticassociation.org/IPAcharts/common_files/pdfs/pdfs_IPA_charts_HHD/IPA_chart_HHD_2015.pdf | ok
- Interferensi fonologi pemelajar BIPA dengan bahasa pertama bahasa Prancis dalam pelafalan kosakata bahasa Indonesia | https://ojs.badanbahasa.kemendikdasmen.go.id/jurnal/index.php/bipa/article/download/6096/2064 | ok
- An Introduction to American English Phonetics - Initial and final devoicing | https://opentextbooks.rug.nl/americanenglishphonetics2/chapter/10-1-1-initial-and-final-devoicing/ | ok
```

**Note per sumber:**
- The International Phonetic Alphabet - revised to 2015: tabel Consonants (Pulmonic), cara, tempat, dan suara.
- Interferensi fonologi pemelajar BIPA: Lantika dan Cholsy, JBIPA 5(1), 2023, hlm. 14, inventaris konsonan Indonesia; sampel penutur Prancis, bukan pembelajar Inggris Indonesia.
- An Introduction to American English Phonetics - Initial and final devoicing: Broeders dan Gussenhoven, American English, bagian Initial and final devoicing; contoh lenis akhir dan durasi vokal.
- Pronunciation symbols: bagian Consonants dan UK/US; belum memverifikasi perbandingan inventaris konsonan bahasa Indonesia.
- Voiced and unvoiced consonants: bagian prosedur dan pasangan bersuara/tak bersuara, misalnya *van/fan* dan *gin/chin*.

**Temuan koreksi 1 - pasangan minimal.** Bagian "Contoh dan pembahasan" menyebut *choose* /tʃuːz/ dan *shoes* /ʃuːz/ "hampir minimal". British Council [Minimal pair](https://www.teachingenglish.org.uk/professional-development/teachers/teaching-knowledge-database/d-h/minimal-pair) mendefinisikan "only have one sound different". [Cambridge choose](https://dictionary.cambridge.org/pronunciation/english/choose) memberi /tʃuːz/ dan [Cambridge shoe](https://dictionary.cambridge.org/pronunciation/english/shoe) memberi bentuk tunggal /ʃuː/. Berdasarkan transkripsi bentuk jamak /ʃuːz/ yang tercantum pada materi, dua bentuk berbeda satu fonem awal: usulan ubah menjadi "pasangan minimal". **Perlu cek:** halaman Cambridge *shoe* tidak menampilkan transkripsi *shoes*; pelafalan bentuk jamak perlu diverifikasi langsung untuk menutup bukti. Dibuka 2026-12-06.

**Temuan koreksi 2 - bunyi akhir.** Bagian "Konsonan akhir bersuara" menyarankan mempertahankan getaran sampai akhir; penjelasan soal menganggap getaran harus dipertahankan. Broeders dan Gussenhoven, bagian Initial and final devoicing, memberi contoh bunyi akhir yang "are all finally devoiced" dan menjelaskan peran durasi vokal sebelumnya pada American English. Usul: jelaskan bahwa realisasi bersuara dapat melemah atau hilang sebagian, dan pembeda melibatkan beberapa petunjuk, bukan getaran wajib. Jangan menyimpulkan otomatis bahwa semua aksen sama. Dibuka 2026-12-06.

Belum bersumber: perbandingan fonem bahasa Indonesia-Inggris secara spesifik, klaim kebiasaan dan kesulitan penutur Indonesia, pengucapan nama diri, serta gugus konsonan. Artikel JBIPA mengulas inventaris Indonesia dan pembelajar berbahasa pertama Prancis, bukan bukti langsung kesulitan pembelajar Indonesia.

## 03 — Vokal, diftong, dan schwa

| Sumber lama | Keputusan | Alasan |
|---|---|---|
| English phonology — https://en.wikipedia.org/wiki/English_phonology | Ganti | C; ganti peta simbol dan schwa. |
| International Phonetic Alphabet — https://en.wikipedia.org/wiki/International_Phonetic_Alphabet | Ganti | C; ganti panduan simbol IPA. |
| Indonesian phonology — https://en.wikipedia.org/wiki/Indonesian_phonology | Hapus | C; diganti artikel jurnal tentang vokal Indonesia, sedangkan perbandingan rinci masih perlu rujukan. |

```yaml
sources:
- Pronunciation symbols | https://dictionary.cambridge.org/help/phonetics.html | perlu-cek
- Schwa | https://www.teachingenglish.org.uk/professional-development/teachers/teaching-knowledge-database/q-s/schwa | ok
- English phonemic chart | https://www.teachingenglish.org.uk/sites/teacheng/files/PhonemicCharts.pdf | ok
- The International Phonetic Alphabet - revised to 2015 | https://www.internationalphoneticassociation.org/IPAcharts/common_files/pdfs/pdfs_IPA_charts_HHD/IPA_chart_HHD_2015.pdf | ok
- Interferensi fonologi pemelajar BIPA dengan bahasa pertama bahasa Prancis dalam pelafalan kosakata bahasa Indonesia | https://ojs.badanbahasa.kemendikdasmen.go.id/jurnal/index.php/bipa/article/download/6096/2064 | ok
```

**Note per sumber:**
- The International Phonetic Alphabet - revised to 2015: tabel Vowels dan Suprasegmentals, posisi vokal dan tanda panjang.
- Interferensi fonologi pemelajar BIPA: Lantika dan Cholsy, JBIPA 5(1), 2023, hlm. 14, membedakan 10 bunyi vokal dan enam fonem; studi penutur Prancis.
- Pronunciation symbols: bagian Vowels, simbol /iː/, /ɪ/, /ə/, diftong dan perbedaan UK/US; belum menguji klaim vokal bahasa Indonesia.
- Schwa: definisi /ə/ sebagai vokal tak bertekanan dan contoh banana.
- English phonemic chart: tabel monoftong dan diftong pada halaman pertama; gunakan hanya sebagai peta model pengucapan, bukan seluruh variasi dialek.

**Temuan koreksi:** tidak ditemukan pertentangan pada klaim yang diperiksa. Artikel JBIPA memberi satu analisis enam fonem vokal dan sepuluh bunyi vokal Indonesia, tetapi tidak memverifikasi semua klaim perbandingan Inggris-Indonesia. Perlu sumber untuk panjang vokal yang membedakan makna, kesulitan penutur Indonesia, dan tiap pasangan minimal pada aksen yang dipilih. Klaim keterpahaman dan pola *silent e* juga belum diperiksa.

## 04 — Tekanan kata, ritme, dan bentuk lemah

| Sumber lama | Keputusan | Alasan |
|---|---|---|
| Stress (linguistics) — https://en.wikipedia.org/wiki/Stress_(linguistics) | Ganti | C; diganti sumber pendidikan langsung. |
| English phonology — https://en.wikipedia.org/wiki/English_phonology | Ganti | C; ganti sumber tentang tekanan dan bentuk lemah. |
| Indonesian phonology — https://en.wikipedia.org/wiki/Indonesian_phonology | Hapus | C; generalisasi tentang bahasa Indonesia memerlukan penelitian yang sesuai. |

```yaml
sources:
- Evaluating speaking — Part 1 | https://www.teachingenglish.org.uk/professional-development/teachers/assessing-learning/evaluating-speaking-part-1 | perlu-cek
- Rhythm | https://www.teachingenglish.org.uk/professional-development/teachers/knowing-subject/rhythm | ok
- English Phonetics and Phonology - Speech Rhythm | https://www.cambridge.org/highereducation/books/english-phonetics-and-phonology/70DA321F274B7A14D475C9856D23F490/speech-rhythm/F56749FF4EF58C2A1D49503294D67A5F | ok
```

**Note per sumber:**
- English Phonetics and Phonology - Speech Rhythm: Frank Lorenz, Cambridge UP, 2025, bab 12, hlm. 161-171; hanya extract penerbit tentang pola tekanan yang dibaca.
- Evaluating speaking — Part 1: Phonological features of speech, stress kata/kalimat dan ritme; tidak memverifikasi klaim ritme atau tekanan bahasa Indonesia.
- Rhythm: bagian connected speech dan schwa; bentuk lemah, elision, linking, assimilation, serta hubungan tekanan dan ritme.

**Temuan koreksi:** tidak ditemukan pertentangan definitif pada klaim yang diperiksa. Dua kalimat contoh yang diklaim “hampir sama panjang” memerlukan bukti pengukuran ujaran, bukan otomatis disimpulkan dari model *stress-timed*. Klaim tekanan bahasa Indonesia dan bahwa latihan tekanan meningkatkan menyimak lebih daripada kosakata masih perlu sumber. Beri label ini pertanyaan audit, bukan koreksi pasti.

## 05 — Intonasi dan bunyi dalam sastra

| Sumber lama | Keputusan | Alasan |
|---|---|---|
| Intonation (linguistics) — https://en.wikipedia.org/wiki/Intonation_(linguistics) | Ganti | C; diganti sumber pendidikan fungsi intonasi. |
| Phonology — https://en.wikipedia.org/wiki/Phonology | Ganti | C; glosarium puisi lebih spesifik untuk efek bunyi. |
| Phonetics — https://en.wikipedia.org/wiki/Phonetics | Hapus | C; terlalu umum untuk klaim sastra. |

```yaml
sources:
- Evaluating speaking — Part 1 | https://www.teachingenglish.org.uk/professional-development/teachers/assessing-learning/evaluating-speaking-part-1 | perlu-cek
- Alliteration | https://www.poetryfoundation.org/education/glossary/Alliteration | ok
- Assonance | https://www.poetryfoundation.org/education/glossary/assonance | ok
- The Raven | https://www.poetryfoundation.org/poems/48860/the-raven | ok
- English Phonetics and Phonology - Intonation | https://www.cambridge.org/highereducation/books/english-phonetics-and-phonology/70DA321F274B7A14D475C9856D23F490/intonation/3CEF1DFB2F4BB6D81E8136F2CE7D5C7B | ok
- Consonance | https://www.poetryfoundation.org/education/glossary/consonance | ok
- Rhyme | https://www.poetryfoundation.org/education/glossary/Rhyme | ok
- Onomatopoeia | https://www.poetryfoundation.org/education/glossary/Onomatopoeia | ok
- Rhythm | https://www.poetryfoundation.org/education/glossary/rhythm | ok
```

**Note per sumber:**
- English Phonetics and Phonology - Intonation: Frank Lorenz, Cambridge UP, 2025, bab 13, hlm. 172-182; hanya extract penerbit tentang perubahan nada yang dibaca.
- Consonance: glosarium, pengulangan atau kesamaan konsonan.
- Rhyme: glosarium, rima akhir dan internal.
- Onomatopoeia: glosarium, kata menirukan bunyi, termasuk buzz dan clang.
- Rhythm: glosarium, pola bunyi dan interval tekanan dalam puisi.
- Evaluating speaking — Part 1: Phonological features of speech dan Communicative functions; intonasi dan tekanan berkaitan dengan sikap dan penekanan, tidak membuktikan setiap pola sebagai aturan mutlak.
- Alliteration: Glossary of Poetic Terms, pengulangan bunyi konsonan awal yang bertekanan.
- Assonance: Glossary of Poetic Terms, pengulangan bunyi vokal.
- The Raven: baris pertama dan bait ketiga untuk teks asli Poe; efek muram merupakan interpretasi, bukan fakta yang dinyatakan sumber.

**Temuan koreksi:** tidak ditemukan pertentangan pada klaim yang diperiksa. Definisi konsonansi, rima, onomatope dan ritme ditunjang glosarium di atas. Perlu sumber untuk kutipan Tennyson dan teknik kompensasi penerjemahan; pola intonasi serta efek emosional bunyi perlu diberi konteks dan dicek, bukan dipastikan dari dua glosarium.

## _subject — Bunyi Bahasa

| Sumber lama | Keputusan | Alasan |
|---|---|---|
| Phonetics — https://en.wikipedia.org/wiki/Phonetics | Ganti | C; sumber pengajaran yang lebih langsung. |
| Phonology — https://en.wikipedia.org/wiki/Phonology | Ganti | C; ganti penjelasan fonem/alofon. |
| International Phonetic Alphabet — https://en.wikipedia.org/wiki/International_Phonetic_Alphabet | Ganti | C; ganti panduan simbol kamus. |
| English phonology — https://en.wikipedia.org/wiki/English_phonology | Hapus | C; cakupan sudah diarahkan ke sumber spesifik pelajaran. |
| Indonesian phonology — https://en.wikipedia.org/wiki/Indonesian_phonology | Hapus | C; belum ada pengganti Indonesia yang terverifikasi. |

```yaml
sources:
- Allophone | https://www.teachingenglish.org.uk/professional-development/teachers/teaching-knowledge-database/c/allophone | ok
- Pronunciation symbols | https://dictionary.cambridge.org/help/phonetics.html | perlu-cek
- The International Phonetic Alphabet - revised to 2015 | https://www.internationalphoneticassociation.org/IPAcharts/common_files/pdfs/pdfs_IPA_charts_HHD/IPA_chart_HHD_2015.pdf | ok
```

**Note per sumber:**
- The International Phonetic Alphabet - revised to 2015: bagan konsonan, vokal dan suprasegmental; bukan inventaris bahasa Indonesia.
- Allophone: definisi dan contoh variasi pengucapan /l/ dalam kata.
- Pronunciation symbols: bagian Vowels, Consonants, Stress and syllable division; belum membuktikan kesulitan khusus penutur Indonesia.

**Temuan koreksi:** belum ada. Dua sumber ini hanya mendukung sebagian outcome modul; rincian lain ada pada sumber pelajaran dan masih membutuhkan tindak lanjut di bawah.

## Belum dipastikan dan batas validasi

1. Pembahasan lengkap *spin* setelah halaman 10 cuplikan, tekanan bahasa Indonesia, dan perbandingan Inggris-Indonesia masih memerlukan sumber khusus. Artikel JBIPA hanya mendukung inventaris vokal/konsonan Indonesia dalam batas studi yang disebut.
2. Aspek kesulitan pembelajar Indonesia, dampak pada keterpahaman, klaim perbandingan durasi dan efektivitas latihan; contoh serta seluruh latihan belum di-QA.
3. Sumber untuk teks Tennyson dan kompensasi terjemahan; keputusan analisis efek puisi perlu ditinjau secara kontekstual.
4. Cek mandiri menemukan 6 blok dengan sedikitnya dua sumber B tiap berkas, tanpa Wikipedia, dengan note per sumber. Status `perlu-cek` menyatakan cakupan klaim belum lengkap. Enam blok YAML diuji dengan parseSourceLines dari lib/study.ts: 28 baris terbaca, status dan URL sesuai. Pemeriksaan ulang judul URL oleh QA masih diperlukan.
