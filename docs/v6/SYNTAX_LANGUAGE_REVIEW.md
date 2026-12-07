# Review Bahasa Independen — Golden Fixture Sintetis Bedah Sintaks

- **Reviewer:** Terriya
- **Tanggal:** 2026-12-07 (Asia/Jakarta)
- **Berkas yang ditinjau:** `lll-alur-v6/hasil/syntax-reliability-work/data/syntax-golden/fixtures.json`
- **SHA256:** `457b8ce6ba688d1d9006c1678b9f275e76ed86e4a4c6f1b311ec89cdcb602319`
- **Acuan spek:** `lll-alur-v6/38-Perbaikan-Bedah-Sintaks/01-PRD.md` (AC1–AC7)

---

## Ringkasan Keputusan

**6 dari 6 fixture: PASS** (read-only; tidak ada koreksi peran sintaksis yang wajib diubah).
Seluruh fixture memenuhi `concat(tokens) == text`, hanya memakai peran sah (`Subject`, `Verb`, `Object`, `Other`), tidak ada token kosong, dan mempertahankan analisis tingkat klausa utama (*main-clause level*) dengan `Other` netral secara konsisten.

---

## Keputusan per Fixture

| # | ID Fixture | Keputusan | `concat == text` | Catatan Pemeriksaan Pedagogis & Sintaksis |
|---|---|---|---|---|
| 1 | `great-expectations-1` | **pass** | `True` (15 token) | Konstruksi absolut awal (*My father’s family name being Pirrip, and my Christian name Philip,*), konjungtif *So,*, komplemen objek *Pip*, dan komplemen predikatif pasif *Pip.* tepat dibiarkan `Other`. `my infant tongue` (`Subject`), `could make` (`Verb`), `nothing longer or more explicit than Pip` (`Object`), `I` (`Subject`), `called` (`Verb`), `myself` (`Object`), dan `came to be called` (`Verb`) akurat. |
| 2 | `great-expectations-2` | **pass** | `True` (28 token) | Klausa subordinat awal (*As I never saw...*) dan frasa preposisi/apositif pembuka (*From the character...*, *To five little stone lozenges...*) tepat dibiarkan `Other`. Pasif `were unreasonably derived` (`Verb`) tanpa `Object`, verba ditransitif `gave` memisahkan `me` (`Object`) dan `an odd idea...` (`Object`), `drew` (`Verb`) + `a childish conclusion...` (`Object`), serta kopula `am` (`Verb`) + `indebted...` (`Other`) konsisten. *Catatan opsional (non-penghambat):* tiga span (`The shape of the letters on my father’s,`, `an odd idea ... hair.`, `a childish conclusion ... sickly.`) menyertakan koma/titik akhir di dalam `Subject`/`Object` alih-alih dipisah ke `Other` seperti di fixture lain; secara peran sintaksis tetap sah. |
| 3 | `passive` | **pass** | `True` (4 token) | `The ideas` (`Subject`), `were derived` (`Verb`), ` from the letters.` (`Other`) tepat tanpa `Object`. |
| 4 | `coordination` | **pass** | `True` (8 token) | Subjek bersama `She` (`Subject`), `read` (`Verb`), `the book` (`Object`), ` and ` (`Other`), `smiled` (`Verb` intransitif tanpa objek), `.` (`Other`) akurat. |
| 5 | `subordinate` | **pass** | `True` (5 token) | Klausa adverbial subordinat `When the rain stopped, ` (`Other`), `we` (`Subject`), `left` (`Verb`), `.` (`Other`) akurat sesuai tingkat klausa utama. |
| 6 | `complement` | **pass** | `True` (4 token) | `He` (`Subject`), `became` (`Verb`), ` quiet.` (`Other`) tepat membiarkan komplemen adjektiva kopula netral. |

---

## Batas Cakupan

- Fixture ini adalah **contoh golden sintetis** untuk pengujian kontrak dan pedagogi, **bukan keluaran model AI produksi**; kelulusan fixture ini tidak membuktikan akurasi model nyata di produksi.
- Review bersifat *read-only*: tidak mengubah `fixtures.json`, kode, basis data, model, atau PR.
