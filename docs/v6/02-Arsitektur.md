# 02 Arsitektur

Next.js 16.2 App Router, React 19, Supabase, Tailwind v4. Aturan repo tetap berlaku (`docs/HANDOFF_NEXT_SESSION.md`, `docs/v3|v4|v5/HANDOFF.md`): `requireUser()`/`requireAdmin()`, `runAI()` + `checkRateLimit`, `params` sebagai Promise, teks UI berbahasa Indonesia, kode tetap jalan sebelum migrasi (tangkap `42P01`/`42703`/`PGRST205`/`PGRST204`), dan tanpa dependency baru.

## Skema yang dipakai (sudah ada di produksi)
`course_units(slug,title,cefr_level,sort_order,steps,status)`, `unit_progress(user_id,unit_slug,step_index,completed_at)`, `study_subjects(slug,stage,title,description_id,sort_order,status)`, `study_lessons(slug,subject_slug,sort_order,title,objectives,body_md,summary_md,task,tool_paths,status)`, `lesson_progress(user_id,lesson_slug,completed_at)`, `profiles(... cefr_level, preferences jsonb, ...)`, `level_test_sessions`, `activity_logs`, dan tabel SRS/vocabulary yang ada.

## Migrasi baru (ditulis di `supabase/migrations/`, RLS per pengguna, idempoten)
| No | Tabel | Kolom inti | Dipakai |
|---|---|---|---|
| 0026 | `lesson_reflections` | user_id, item_kind ('lesson'/'unit'), item_slug, answer text ≤ 2000, updated_at; PK (user_id,item_kind,item_slug) | K23 |
| 0026 | `lesson_feedback` | id, user_id, item_kind, item_slug, body ≤ 1000, created_at; admin baca semua | K25 |
| 0027 | `tutor_tasks` | id, user_id, item_kind, item_slug, style, prompt_md, due_at, status ('aktif','dikirim','dinilai','terlewat'), answer, result jsonb {nilai, koreksi, konsep_lemah[]}, created_at | K32–K35 |
| 0028 | `placement_attempts` | id, user_id, stages jsonb, result_level, created_at | K36 |
| 0028 | `mock_attempts` | id, user_id, exam_slug, sections jsonb, scores jsonb, started_at, submitted_at | K37 |
| 0028 | seed `ai_feature_routes` | key `tutor-task-generate`, `tutor-task-grade`, `mock-writing-grade`, `lesson-ask` | runAI |

Status tur dan gaya tutor disimpan di `profiles.preferences` (`{ tour_v6: 'done'|'skipped', tutor_style: 'tegas'|'ramah'|'santai' }`), tanpa migrasi. **Migrasi tidak dijalankan oleh agen pelaksana**; koordinator memasangnya ke produksi setelah PR ditinjau.

## Modul murni baru (diuji unit)
| File | Isi |
|---|---|
| `lib/primary-nav.ts` | 4 tujuan + Menu (path, label, ikon, `match`) |
| `lib/learning-path.ts` | `buildLearningPath(...)` → `{ summary:{level, percentToNext, done, current, next, indexOf:{n,m}}, levels:[{code:'A0'|'A1'|'A2', items:[{code:'A1.3', slug, title, href, state, support[]}], done, total}], gates:[…], stages:[{stage, items:[{code:'F.2', …}]}], fallback }` |
| `lib/lesson-markup.ts` | Parser markup konten: `{{istilah|penjelasan}}` → token Istilah; blok ```` ```langkah ```` (langkah dipisah `---`) → Diagram bertahap; bagian `## Kenapa ini penting` → kotak; perkiraan waktu baca (200 kata/menit, minimal 1) |
| `lib/reader-tools.ts` | Grup panel Alat (pahami/bedah/ubah) dan `toolsForLevel` |
| `lib/vocab-lab.ts` | Pemilih format per kata (kartu, mcq, match, ketik, cloze, dikte, terjemah) dari riwayat jawaban; urutan antrean mengikuti SRS yang ada |
| `lib/grammar-lab.ts` | Soal susun kalimat dari kalimat contoh modul (`order`) dan perbaiki kesalahan dari data Kesalahan Umum |
| `lib/placement-stages.ts` | Tahap A1–C1, ambang lanjut, penentuan level akhir |
| `lib/tutor.ts` | Status tugas (aktif → terlewat bila `now > due_at`), penggabungan konsep lemah, prompt per gaya |
| `lib/tour.ts` | Langkah tur, target `data-tour="…"`, status dari preferences |
| `lib/vocab-hub.ts` | Kartu hub Kata |

## Halaman & komponen
| Path / file | Isi |
|---|---|
| `app/(dashboard)/belajar/page.tsx` | Peta Belajar (K2–K3) |
| `app/(dashboard)/kata/page.tsx`, `kata/lab/page.tsx` | Hub Kata, Vocab Lab |
| `app/(dashboard)/belajar/grammar-lab/[slug]/page.tsx` | Grammar Lab per modul |
| `app/(dashboard)/tutor/page.tsx` | Daftar tugas tutor, kirim jawaban, hasil |
| `app/(dashboard)/ujian/page.tsx`, `ujian/[slug]/page.tsx` | Simulasi ujian; konten di `content/mock-exams/<slug>.json` (draft sampai ditinjau) |
| `app/(dashboard)/english-lab/placement-test/page.tsx` | Diubah ke tahap (K36); route sama |
| `app/(dashboard)/modul/[subject]/[lesson]/page.tsx`, `kursus/[slug]/page.tsx` | Tambah header waktu baca, Kenapa penting, Istilah, Diagram, Refleksi, Tanya Kala, Umpan balik, Berikutnya |
| `components/learn/Term.tsx`, `StepDiagram.tsx`, `WhyBox.tsx`, `Reflection.tsx`, `AskKala.tsx`, `LessonFeedback.tsx`, `NextLesson.tsx` | Komponen pelajaran |
| `components/tour/Tour.tsx` | Spotlight + gelembung Kala; fokus terkunci di gelembung, Esc = lewati |
| `components/illustrations/Kala.tsx` | `<Kala pose="menyapa|berpikir|merayakan|bingung|membaca|tidur" size>`; memuat SVG inline dari `public/illustrations/kala-*.svg` |
| `components/reader/ReaderToolsPanel.tsx` | Panel Alat di pembaca |
| API baru: `app/api/tutor/route.ts` (buat tugas, kirim, nilai), `app/api/lesson/ask/route.ts`, `app/api/lesson/reflection/route.ts`, `app/api/lesson/feedback/route.ts`, `app/api/placement/route.ts`, `app/api/mock/route.ts` | Semua `requireUser()`; route AI memakai `runAI` + `checkRateLimit` + batas ukuran input |

Navigasi, Beranda pemula, onboarding, panel Alat, hub, ruang ringkas, label jujur: sama seperti versi 4 Des (lihat bagian di bawah).

## Alur data penting
- **Peta Belajar**: `loadUnits` + `loadUnitProgress` (kursus), `loadStudyIndex` + `loadCompletedLessons` (modul), dan `cefr_level` profil → `buildLearningPath` → render. Persentase: modul selesai ÷ total modul di level/tahap berjalan. "Modul N dari M" dihitung lintas seluruh peta.
- **Tanya Kala**: kirim `{kind, slug, question}`; server memuat judul + `summary_md` (atau 1.500 karakter pertama `body_md`) sebagai konteks → `runAI('lesson-ask')`.
- **Tutor**: `POST /api/tutor {action:'create', kind, slug}` → AI membuat tugas dari ringkasan + konsep lemah terakhir; `{action:'submit', id, answer}` → AI menilai dengan rubrik JSON → simpan `result`. Konsep lemah diambil oleh `getNextStep` sebagai saran (tanpa poin).
- **Placement**: soal per tahap dari bank soal yang ada (`exercises` ber-`cefr_level`); penilaian di server; ambang lanjut 60%.
- **Simulasi ujian**: kunci jawaban hanya di server; bagian Menulis dinilai `runAI('mock-writing-grade')`.

## Panel Alat di pembaca (tetap)
Pilih teks (3–4.000 karakter) → aksi **Alat** → grup `pahami` (idiom-detector, nuance-detector, difficulty-analyzer, literary-synonyms), `bedah` (rhetorical-spotter, diction-lab, conflict-mapper, imagery-grader, sentiment-spectrum, critical-lens), `ubah` (era-translator, mood-transformer, metaphor-generator, character-monologue) → `POST /api/tools/dynamic` → hasil Markdown; pengguna ≤ A2 hanya melihat grup pahami terbuka; [Buka di halaman alat] → `/tools/<id>?text=`.

## Navigasi, Beranda, hub, ruang (tetap dari versi 4 Des)
`MobileBottomNav`/`Sidebar` membaca `lib/primary-nav.ts`; Beranda mode pemula (`isBeginnerHome`); onboarding tiga pilihan; `/library` bertab; `lib/rooms.ts` `SECTION_LIMIT = 5` + "Lihat semua di Kotak alat"; `/ruang/belajar-dasar` → redirect `/belajar`; label baru; gabungan & label jujur sesuai 05-Audit; `tests/menu-coverage.test.mts` diperbarui.

## Ilustrasi
`public/illustrations/kala-{menyapa,berpikir,merayakan,bingung,membaca,tidur}.svg` **sudah dibuat** di `Shared/lll-alur-v6/maskot/pose/` (2,6–3,7 KB, 5–6 warna, tanpa filter/class; generator `kala_poses.py`); salin apa adanya. Animasi kedip/lambai pada pose menyapa sudah ada (SMIL); komponen tetap mematikan animasi saat reduced-motion. Yang masih harus dibuat: `level-{a0,a1,a2,b1,b2,c1}.svg`, `tahap-{fondasi,transisi,pendalaman,lanjut}.svg` dengan gaya yang sama. **Mode gelap:** garis tinta Kala tenggelam di latar gelap, jadi komponen `Kala` diberi latar medali `#EDE6D6` bersudut 28px (lihat `pose/lembar-gelap.png`). SVG 1.1 bersih (tanpa class CSS eksternal, tanpa filter), animasi lewat CSS di komponen dengan `@media (prefers-reduced-motion: reduce)` mematikannya. `alt` kosong untuk dekorasi; bila bermakna, beri `aria-label`.

## Kasus khusus
- Tanpa CEFR → dianggap pemula.
- Modul/pelajaran tanpa markup baru → komponen baru tidak tampil (tidak ada teks karangan).
- Tutor/AI gagal (429/500) → pesan Indonesia di tempat, dan tugas tidak dibuat setengah jadi.
- Tur: elemen target tidak ada (mis. layar sempit) → langkah dilewati, bukan error.
