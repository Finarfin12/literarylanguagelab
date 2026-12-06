-- Content patch: audit sumber & koreksi modul struktur-kalimat-dasar (2026-12-06)
-- DIHASILKAN dari berkas di branch konten/audit-sumber-struktur memakai scripts/lib/load-modules.mjs (parser yang sama
-- dengan scripts/import-modules.mjs); hanya kolom yang berbeda dari main yang diubah. Jangan edit tangan.
-- Menyentuh 6 baris modul (1 study_subjects + 5 study_lessons) + 1 baris exercises, semua dengan WHERE eksplisit.
-- JANGAN dijalankan sebelum PR di-merge. Setiap UPDATE diperiksa jumlah barisnya (harus 1); bila tidak, transaksi dibatalkan.

BEGIN;

-- _subject: struktur-kalimat-dasar
WITH u AS (
  UPDATE study_subjects
  SET
  sources = $j$[{"title":"Present simple","url":"https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/present-simple","status":"ok"},{"title":"Parts of Speech Overview","url":"https://owl.purdue.edu/owl/general_writing/mechanics/parts_of_speech_overview.html","status":"ok"}]$j$::jsonb,
  updated_at = NOW()
  WHERE slug = 'struktur-kalimat-dasar'
  RETURNING 1
)
SELECT CASE WHEN (SELECT count(*) FROM u) = 1 THEN 1 ELSE 1/(SELECT 0) END AS study_subjects_1;

-- pelajaran struktur-kalimat-1-kelas-kata (kolom: sources)
WITH u AS (
  UPDATE study_lessons
  SET
  sources = $j$[{"title":"Parts of Speech Overview","url":"https://owl.purdue.edu/owl/general_writing/mechanics/parts_of_speech_overview.html","status":"ok"},{"title":"Word classes and phrase classes","url":"https://dictionary.cambridge.org/grammar/british-grammar/word-classes-and-phrase-","status":"perlu-cek"}]$j$::jsonb,
  updated_at = NOW()
  WHERE slug = 'struktur-kalimat-1-kelas-kata' AND subject_slug = 'struktur-kalimat-dasar'
  RETURNING 1
)
SELECT CASE WHEN (SELECT count(*) FROM u) = 1 THEN 1 ELSE 1/(SELECT 0) END AS study_lessons_2;

-- pelajaran struktur-kalimat-2-subjek-dan-kata-kerja (kolom: sources)
WITH u AS (
  UPDATE study_lessons
  SET
  sources = $j$[{"title":"Making Subjects and Verbs Agree","url":"https://owl.purdue.edu/owl/general_writing/grammar/subject_verb_agreement.html","status":"ok"},{"title":"Present simple","url":"https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/present-simple","status":"perlu-cek"}]$j$::jsonb,
  updated_at = NOW()
  WHERE slug = 'struktur-kalimat-2-subjek-dan-kata-kerja' AND subject_slug = 'struktur-kalimat-dasar'
  RETURNING 1
)
SELECT CASE WHEN (SELECT count(*) FROM u) = 1 THEN 1 ELSE 1/(SELECT 0) END AS study_lessons_3;

-- pelajaran struktur-kalimat-3-kala-sederhana (kolom: body_md, sources)
WITH u AS (
  UPDATE study_lessons
  SET
  body_md = $t$## Waktu pada kata kerja

Perhatikan dua kalimat bahasa Indonesia ini: *Saya makan nasi*. *Kemarin saya makan nasi*. Kata kerja *makan* sama persis; waktu ditunjukkan oleh kata lain (*kemarin*, *besok*, *sudah*, *akan*). Bahasa Inggris bekerja berbeda: **waktu ditandai pada kata kerja itu sendiri.**

> I eat rice. (kebiasaan atau fakta)
> I ate rice yesterday. (sudah terjadi)
> I will eat rice tomorrow. (akan terjadi)

Itulah arti **kala** (*tense*). Secara teknis bahasa Inggris hanya memiliki dua tense dasar (present dan past), tetapi dalam pengajaran kita sering membahas tiga pola waktu dasar: simple present, simple past, dan simple future. Kesalahan paling umum penutur bahasa Indonesia adalah memakai bentuk dasar untuk semua waktu, misalnya *Yesterday I eat rice*, karena kata *yesterday* sudah terasa cukup. Dalam bahasa Inggris, kata penanda waktu **dan** bentuk kata kerja keduanya harus sesuai.

## Simple present: kebiasaan, fakta, dan jadwal

Bentuknya sudah kamu kenal dari pelajaran 2: kata kerja dasar, ditambah -s/-es untuk *he, she, it*.

Dipakai untuk:

- **kebiasaan:** *She walks to work every day.*
- **fakta umum:** *Water boils at 100 degrees Celsius.*
- **jadwal tetap:** *The train leaves at nine.*

Penanda yang sering menyertai: *always, usually, often, sometimes, never, every day, on Mondays*. Negatif dan pertanyaan memakai *do/does*: *She does not walk to work. Does she walk to work?*

Perhatikan: simple present **bukan** untuk "sedang terjadi sekarang". Untuk "sedang makan", bahasa Inggris memakai bentuk lain (*is eating*), yang tidak dibahas di sini.

## Simple past: peristiwa yang sudah selesai

Dipakai untuk kejadian yang sudah selesai pada waktu yang jelas di masa lampau.

- **Kata kerja beraturan** menambah **-ed**: *walk → walked*, *watch → watched*. Ada penyesuaian ejaan: *study → studied*, *stop → stopped*, *like → liked*.
- **Kata kerja tak beraturan** berubah bentuk dan harus dihafal: *go → went*, *eat → ate*, *see → saw*, *have → had*, *make → made*, *buy → bought*.

Penanda yang sering menyertai: *yesterday, last week, in 2019, two days ago*.

Negatif dan pertanyaan memakai ***did***, dan kata kerja utama **kembali ke bentuk dasar**:

> She went home. → She **did not (didn't) go** home. → **Did** she **go** home?

Kesalahan yang sangat umum: *She didn't went* atau *Did she went?* Penanda lampau sudah dipikul oleh *did*, jadi kata kerja utamanya tidak diubah lagi. (Pola yang sama dengan *does* di present simple.)

## Simple future: rencana dan prediksi

Bentuk paling dasar: ***will* + kata kerja dasar**. *Will* tidak berubah untuk subjek apa pun dan tidak memakai -s.

> They will arrive tomorrow. → They will not (won't) arrive tomorrow. → Will they arrive tomorrow?

Dipakai untuk keputusan saat berbicara (*I'll call a taxi*), janji, dan prediksi. Untuk rencana yang sudah diputuskan sebelumnya, bahasa Inggris sering memakai *be going to* (*We are going to visit Bali next month*); untuk sekarang, pegang *will* dahulu. Penanda yang sering menyertai: *tomorrow, next week, soon, in two days*.

## Tiga kala berdampingan

| | Simple present | Simple past | Simple future |
|---|---|---|---|
| Positif | *She works.* | *She worked.* | *She will work.* |
| Negatif | *She does not work.* | *She did not work.* | *She will not work.* |
| Pertanyaan | *Does she work?* | *Did she work?* | *Will she work?* |
| Penanda | *every day, always* | *yesterday, last year* | *tomorrow, next week* |

Perhatikan pola yang berulang di negatif dan pertanyaan: kata bantu (*does, did, will*) menanggung waktu dan subjek, sedangkan kata kerja utama berada di bentuk dasar.

## Contoh dan pembahasan

Perbaiki kalimat-kalimat berikut.

> 1. Yesterday my father go to Surabaya.
> 2. She didn't went to the party last night.
> 3. Tomorrow we visit our grandmother. (maksudnya: kami akan berkunjung)

**Kalimat 1.** *Yesterday* menunjukkan lampau, jadi kata kerja harus lampau. *Go* tak beraturan: *went*. Hasil: *Yesterday my father went to Surabaya.*

**Kalimat 2.** *Didn't* sudah menandai lampau, jadi kata kerja kembali dasar: *She didn't go to the party last night.*

**Kalimat 3.** Dalam bahasa Indonesia *Besok kami mengunjungi nenek* wajar. Dalam bahasa Inggris, kita menandai masa depan: *Tomorrow we will visit our grandmother.* (Present simple untuk masa depan memang ada, misalnya untuk jadwal tetap seperti *The train leaves tomorrow*, atau setelah *when* dan *if*; bentuk lain seperti *be going to* dan *present continuous* juga dipakai sesuai konteks.)

Strategi memeriksa: **(1)** cari penanda waktu, **(2)** tentukan kalanya, **(3)** pasang bentuk kata kerja dan kata bantu yang sesuai, **(4)** untuk negatif dan pertanyaan, pastikan kata kerja utama kembali ke bentuk dasar.$t$,
  sources = $j$[{"title":"Present simple","url":"https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/present-simple","status":"ok"},{"title":"Past simple","url":"https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/past-simple","status":"ok"},{"title":"Talking about the future","url":"https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/talking-about-future","status":"ok"}]$j$::jsonb,
  updated_at = NOW()
  WHERE slug = 'struktur-kalimat-3-kala-sederhana' AND subject_slug = 'struktur-kalimat-dasar'
  RETURNING 1
)
SELECT CASE WHEN (SELECT count(*) FROM u) = 1 THEN 1 ELSE 1/(SELECT 0) END AS study_lessons_4;

-- latihan mod:struktur-kalimat-3-kala-sederhana:3 (kolom: explanation_id, prompt)
WITH u AS (
  UPDATE exercises
  SET
  explanation_id = $t$Every morning menunjukkan kebiasaan (present), last week menunjukkan kejadian yang sudah selesai (past), dan tomorrow umumnya menjadi petunjuk masa depan (future), meski bentuk lain bisa dipakai tergantung konteks.$t$,
  prompt = $j${"lefts":["every morning","last week","tomorrow"],"rights":["Simple present","Simple past","Simple future"],"instruction":"Pasangkan penanda waktu dengan kala yang paling sesuai sebagai petunjuk dalam latihan ini."}$j$::jsonb
  WHERE lesson_slug = 'struktur-kalimat-3-kala-sederhana' AND subject_slug = 'struktur-kalimat-dasar' AND tags @> ARRAY['mod:struktur-kalimat-3-kala-sederhana:3']::text[]
  RETURNING 1
)
SELECT CASE WHEN (SELECT count(*) FROM u) = 1 THEN 1 ELSE 1/(SELECT 0) END AS exercises_5;

-- pelajaran struktur-kalimat-4-kata-kerja-bantu-modal (kolom: body_md, sources)
WITH u AS (
  UPDATE study_lessons
  SET
  body_md = $t$## Apa itu kata kerja bantu?

**Kata kerja bantu** (*auxiliary verb*) adalah kata kerja yang "membantu" kata kerja utama: menandai waktu, membentuk negatif dan pertanyaan, atau menambahkan makna seperti kemampuan dan kewajiban. Pada pelajaran sebelumnya kamu sudah berjumpa dengan beberapa di antaranya:

- ***do, does, did***: membantu membentuk negatif dan pertanyaan pada kata kerja biasa.
- ***be* (am, is, are, was, were)**: membantu membentuk bentuk sedang berlangsung (*is reading*) dan pasif; juga berdiri sendiri sebagai kata kerja utama (*She is tired*).
- ***have, has, had***: membantu membentuk kala perfect (lanjutan; tidak dibahas di sini).
- **kata kerja modal**: *can, could, may, might, will, would, should, must*.

Pelajaran ini fokus pada *do/does/did* untuk pertanyaan dan negatif, serta modal yang paling berguna.

## Pertanyaan ya/tidak

Pertanyaan yang jawabannya ya atau tidak dibentuk dengan menaruh kata bantu **di depan subjek**.

| Kalimat | Pertanyaan |
|---|---|
| She works here. | **Does** she work here? |
| They played football. | **Did** they play football? |
| He is a teacher. | **Is** he a teacher? |
| You can swim. | **Can** you swim? |

Kata kerja biasa memakai *do/does/did*. Verb to be dan modal **sendirinya** yang pindah ke depan subjek, tanpa *do*. Kesalahan umum: *Do you are tired?* (salah) atau *Does she can swim?* (salah). Yang benar: *Are you tired? Can she swim?*

## Pertanyaan dengan kata tanya

Taruh kata tanya (*what, where, when, why, who, how*) di depan, lalu lanjutkan dengan pola pertanyaan di atas:

> Where **does** she work? ... When **did** they arrive? ... What **can** you see?

Pengecualian: bila kata tanya itu sendiri adalah subjek, pertanyaan biasa tidak memakai kata bantu tambahan (*Who lives here?*). Bentuk *do/does* hanya muncul bila ingin memberi penegasan khusus (*Who does live here?*).

## Negatif

Negatif memakai *not* setelah kata bantu: *does not (doesn't) work*, *did not (didn't) go*, *is not (isn't) ready*, *cannot (can't) swim*. Kata kerja utama setelahnya selalu bentuk dasar.

## Kata kerja modal

Modal menambahkan sikap pembicara: seberapa mungkin, seberapa wajib, atau seberapa boleh sesuatu. Semuanya punya tiga sifat bentuk yang sama:

1. **Tidak berubah** menurut subjek: *she can*, bukan *she cans*.
2. **Diikuti kata kerja dasar tanpa *to***: *I can swim*, bukan *I can to swim*.
3. **Negatif dan pertanyaan tanpa *do***: *can't*, *Can you...?*

| Modal | Makna utama | Contoh |
|---|---|---|
| *can* | kemampuan; izin tak resmi | *She can speak three languages. Can I sit here?* |
| *could* | kemampuan di masa lalu; permintaan sopan | *I could swim when I was six. Could you help me?* |
| *may* | izin resmi; kemungkinan | *May I come in? It may rain tonight.* |
| *should* | saran | *You should drink more water.* |
| *must* | kewajiban kuat; kesimpulan kuat | *Students must wear uniforms. He must be tired.* |
| *will* | masa depan, janji | *I will call you.* |

## Perbedaan penting: *must not* dan *do not have to*

Dua bentuk ini mudah tertukar karena dalam bahasa Indonesia sama-sama terasa "tidak harus".

- ***must not* (*mustn't*)** berarti **dilarang**: *You mustn't smoke here.* (Kamu tidak boleh merokok di sini.)
- ***do not have to* (*don't have to*)** berarti **tidak perlu**, tetapi boleh: *You don't have to come early.* (Kamu tidak harus datang pagi; boleh juga datang lebih awal.)

Memakai *mustn't* ketika maksudmu "tidak perlu" membuat kalimatmu terdengar seperti larangan.

## Contoh dan pembahasan

Perbaiki kalimat-kalimat berikut.

> 1. Does she can drive a car?
> 2. You should to see a doctor.
> 3. Where you live?

**Kalimat 1.** Modal sendiri yang pindah ke depan subjek, tanpa *does*: *Can she drive a car?*

**Kalimat 2.** Setelah modal, kata kerja dasar tanpa *to*: *You should see a doctor.*

**Kalimat 3.** Kata kerja biasa membutuhkan *do/does/did* dalam pertanyaan: *Where do you live?*

Satu lagi untuk membedakan makna: bandingkan *You must not park here* dan *You don't have to park here*. Kalimat pertama berarti parkir di sini dilarang. Kalimat kedua berarti kamu tidak diwajibkan parkir di sini (kamu boleh parkir di tempat lain).$t$,
  sources = $j$[{"title":"Questions and negatives","url":"https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/questions-negatives","status":"ok"},{"title":"Modal verbs","url":"https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/modal-verbs","status":"ok"},{"title":"Modals - permission and obligation","url":"https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/modals-permission-obligation","status":"ok"}]$j$::jsonb,
  updated_at = NOW()
  WHERE slug = 'struktur-kalimat-4-kata-kerja-bantu-modal' AND subject_slug = 'struktur-kalimat-dasar'
  RETURNING 1
)
SELECT CASE WHEN (SELECT count(*) FROM u) = 1 THEN 1 ELSE 1/(SELECT 0) END AS study_lessons_6;

-- pelajaran struktur-kalimat-5-perbandingan (kolom: body_md, sources)
WITH u AS (
  UPDATE study_lessons
  SET
  body_md = $t$## Tiga tingkat perbandingan

Bahasa Indonesia membandingkan dengan kata tambahan: *tinggi*, *lebih tinggi*, *paling tinggi*. Bahasa Inggris memakai dua cara: **mengubah bentuk kata** atau **menambah kata** *more* dan *most*. Ada tiga tingkat:

| Tingkat | Fungsi | Contoh |
|---|---|---|
| *Positive* (dasar) | menyebut sifat | *The tower is tall.* |
| *Comparative* | membandingkan dua hal | *The tower is taller than the house.* |
| *Superlative* | membandingkan tiga hal atau lebih, menunjuk yang tertinggi (dalam percakapan santai kadang juga dipakai untuk dua hal) | *This is the tallest tower in the city.* |

## Adjective pendek: tambah -er dan -est

Adjective satu suku kata, dan banyak yang dua suku kata berakhir *-y*, menambah akhiran.

| Dasar | Comparative | Superlative | Catatan ejaan |
|---|---|---|---|
| *tall* | *taller* | *tallest* | tambah langsung |
| *large* | *larger* | *largest* | berakhir -e: tambah -r, -st |
| *big* | *bigger* | *biggest* | konsonan tunggal setelah vokal tunggal: gandakan konsonan |
| *happy* | *happier* | *happiest* | -y menjadi -i |

## Adjective panjang: more dan most

Adjective dengan dua suku kata atau lebih (umumnya yang tidak berakhir *-y*) banyak memakai *more* dan *most* di depannya, meski beberapa adjective dua suku kata seperti *clever, quiet, narrow, simple* juga bisa memakai *-er/-est*. Bentuk dasarnya tidak berubah saat memakai *more/most*.

> expensive → **more** expensive → **the most** expensive
> interesting → **more** interesting → **the most** interesting

Kesalahan umum: memakai **dua tanda sekaligus**: *more taller*, *most tallest*, *more expensiver*. Pilih salah satu cara saja.

## Bentuk tak beraturan

Beberapa adjective yang sangat sering dipakai berubah bentuk sama sekali, dan harus dihafal.

| Dasar | Comparative | Superlative |
|---|---|---|
| *good* | *better* | *best* |
| *bad* | *worse* | *worst* |
| *far* | *farther* atau *further* | *farthest* atau *furthest* |

Kesalahan khas: *gooder* atau *badder*. Yang benar adalah *better* dan *worse*.

## Pola kalimat perbandingan

**Comparative memakai *than*.**

> My bag is heavier than your bag. ... This exam was more difficult than the last one.

**Superlative biasanya didahului *the*** dan diikuti kelompok pembanding dengan *in* atau *of* (kecuali bila memakai kata ganti kepunyaan seperti *my best*, atau setelah *linking verb* tanpa kata benda seperti *This one is best*).

> She is the best player in the team. ... It was the worst day of my life.

**Sama tingkatnya memakai *as ... as*** (dengan bentuk dasar, bukan comparative).

> He is as tall as his brother. ... This book is not as interesting as that one.

Perhatikan padanan Indonesianya: *lebih ... daripada* = comparative + *than*; *paling* = *the* + superlative; *se-...* atau *sama ... dengan* = *as ... as*.

## Adverb

Adverb juga bisa dibandingkan. Adverb yang bentuknya sama dengan adjective (*fast, hard, early*) mengikuti pola -er/-est: *faster, fastest*. Adverb yang berakhir *-ly* memakai *more* dan *most*: *more quickly, most quickly*. Bentuk tak beraturan: *well → better → best*.

> She runs faster than I do. ... He speaks more slowly than his sister. ... Of all the students, Dina works the hardest.

## Memperkuat, memperlemah, dan "semakin ..., semakin ..."

Untuk menyatakan seberapa besar perbedaannya, taruh kata penguat sebelum comparative: *much*, *far*, atau *a lot* untuk perbedaan besar, dan *a little* atau *slightly* untuk perbedaan kecil.

> This phone is much cheaper than that one. ... My new job is slightly harder than my old one.

Jangan memakai *very* sebelum comparative: *very cheaper* adalah kesalahan. *Very* hanya untuk bentuk dasar (*very cheap*).

Pola "semakin ..., semakin ..." memakai dua comparative yang diawali *the*: *The more you practise, the better you speak.* Kedua bagian saling bergantung: ketika yang pertama naik, yang kedua ikut naik. Ketika adjective pendek dipakai, pola yang sama berlaku: *The earlier you start, the easier it is.*

## Contoh dan pembahasan

Perbaiki kalimat-kalimat berikut.

> 1. This house is more bigger than that one.
> 2. Jakarta is more busy than Bandung.
> 3. She is the more intelligent student in the class.
> 4. My cooking is more good than yours.

**Kalimat 1.** *Big* adjective pendek, jadi pakai -er saja dan gandakan konsonan: *bigger*. Hasil: *This house is bigger than that one.*

**Kalimat 2.** *Busy* dua suku kata berakhir -y, jadi *busier*: *Jakarta is busier than Bandung.* (Ingat -y menjadi -i.)

**Kalimat 3.** Lebih dari dua pelajar dalam satu kelas, jadi superlative, dan *intelligent* adalah adjective panjang: *She is the most intelligent student in the class.*

**Kalimat 4.** *Good* tak beraturan: *better*. Hasil: *My cooking is better than yours.*

Pola memeriksa: **(1)** berapa hal yang dibandingkan? Dua umumnya memakai comparative (meski dalam percakapan santai kadang terdengar superlative), tiga atau lebih memakai superlative. **(2)** Adjective pendek atau panjang atau tak beraturan? **(3)** Pasang pola kalimatnya: *than*, *the*, atau *as ... as*.$t$,
  sources = $j$[{"title":"Comparison - adjectives (bigger, biggest, more interesting)","url":"https://dictionary.cambridge.org/grammar/british-grammar/comparison-adjectives-bigger-biggest-more-i","status":"ok"},{"title":"Comparative and superlative adjectives","url":"https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/comparative-superlative-adjectives","status":"ok"},{"title":"Comparative and superlative adverbs","url":"https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/comparative-superlative-adverbs","status":"ok"}]$j$::jsonb,
  updated_at = NOW()
  WHERE slug = 'struktur-kalimat-5-perbandingan' AND subject_slug = 'struktur-kalimat-dasar'
  RETURNING 1
)
SELECT CASE WHEN (SELECT count(*) FROM u) = 1 THEN 1 ELSE 1/(SELECT 0) END AS study_lessons_7;

COMMIT;
