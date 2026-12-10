import "server-only";
import { createHash } from "node:crypto";
import type { ExerciseDraft } from "../exercises/types";
import { validateExerciseDraft, gradeAnswer } from "../exercises/grade.ts";

// Original pilot material, isolated from legacy published exercises and from client imports.
export const PRIVATE_CATALOG_MARKER = "journey-private-keys-b0-20261208";
export interface PrivateActivity { id: string; exercise: ExerciseDraft; rationales: Record<string, string> }
const base = { cefr_level: "A2", topic_slug: null, unit_slug: null, tags: ["strict-spelling"] };
function activity(id: string, type: "mcq" | "cloze" | "order" | "match", prompt: object, answer: object, explanation: string, rationales: Record<string,string> = {}): PrivateActivity {
  const checked = validateExerciseDraft({ ...base, type, prompt, answer, explanation_id: explanation });
  if (!checked.ok) throw Error(`${id}: ${checked.error}`);
  return { id, exercise: checked.value, rationales };
}
export const PILOT_ACTIVITIES: Record<string, PrivateActivity[]> = {
  "struktur-kalimat-2-subjek-dan-kata-kerja": [
    activity("grammar-agreement", "mcq", { question:"Rina memperkenalkan rutinitas keluarganya. Pilih kalimat yang sesuai untuk satu orang: ayahnya bekerja di rumah.", options:["My father work at home.","My father works at home.","My father working at home."] }, {correct:"My father works at home."},
      "My father adalah subjek tunggal orang ketiga. Dalam present simple, work menjadi works. Bentuk working memerlukan kata kerja bantu dan tidak cocok dengan pola yang diminta.", {
        "My father work at home.":"Work tanpa -s digunakan dengan I, you, we, they atau subjek jamak. My father merujuk satu orang, sehingga gunakan works.",
        "My father works at home.":"Benar: my father adalah orang ketiga tunggal, sehingga kata kerja present simple mendapat -s: works.",
        "My father working at home.":"Working tidak dapat berdiri sebagai kata kerja utama pada pola ini. Untuk rutinitas present simple, gunakan works, bukan working."
      }),
    activity("grammar-be", "cloze", {text:"Dina menjelaskan keadaan keluarganya: I ___ ready, and my brothers ___ ready too.", hint:"Isi dengan bentuk present dari be."}, {blanks:[["am"],["are"]]},
      "I memakai am, sedangkan my brothers adalah subjek jamak dan memakai are. Ready adalah kata sifat; bahasa Inggris memerlukan be sebelum ready pada kalimat ini."),
    activity("grammar-final", "order", {tokens:["breakfast", "makes", "She", "every", "morning"],hint:"Ia menyiapkan sarapan setiap pagi. Susunan dinilai tanpa membedakan huruf besar; tulis awal kalimat dengan huruf besar saat menyalinnya."}, {sentences:["She makes breakfast every morning.","Every morning she makes breakfast."]},
      "She adalah subjek, makes kata kerja present simple untuk orang ketiga tunggal, breakfast objek, dan every morning keterangan waktu. Urutan ini menyampaikan satu rutinitas keluarga dengan jelas.")
  ],
  "keluarga-kata-3-kolokasi-pasangan-alami": [
    activity("collocation-plan", "mcq", {question:"Sebelum membagi tugas kelompok, kamu mengajak teman menyusun rencana. Pilih ungkapan yang lazim.",options:["Let's do a plan.","Let's make a plan.","Let's take a plan."]}, {correct:"Let's make a plan."},
      "Untuk menyusun rencana, pasangan yang lazim ialah make a plan. Kolokasi dipelajari sebagai pasangan, bukan dengan menerjemahkan setiap kata secara terpisah.",{
        "Let's do a plan.":"Do sering dipakai untuk kegiatan atau tugas, misalnya do homework. Untuk menyusun rencana, pasangan yang lazim ialah make a plan.",
        "Let's make a plan.":"Benar: make a plan adalah pasangan yang lazim untuk menyusun rencana sebelum bekerja bersama.",
        "Let's take a plan.":"Take a plan bukan pasangan yang lazim untuk maksud menyusun rencana. Pada situasi ini gunakan make a plan."
      }),
    activity("collocation-pairs", "match", {lefts:["make","do","take"],rights:["homework","a break","a decision"],instruction:"Pasangkan kata kerja dengan satu pasangan yang lazim untuk konteks belajar dan kerja kelompok."}, {pairs:[{left:"make",right:"a decision"},{left:"do",right:"homework"},{left:"take",right:"a break"}]},
      "Pasangan yang diminta adalah make a decision (mengambil keputusan), do homework (mengerjakan PR), dan take a break (beristirahat). Perhatikan bahwa terjemahan Indonesia tidak selalu memakai kata kerja yang sama."),
    activity("collocation-final", "cloze", {text:"Lengkapi ajakan sebelum presentasi: Let's ___ a plan now and ___ a break after practice.",hint:"Pilih make atau take untuk setiap bagian."}, {blanks:[["make"],["take"]]},
      "Make a plan berarti menyusun rencana, sedangkan take a break berarti beristirahat. Dua pasangan ini menyampaikan urutan kerja kelompok: merencanakan dahulu, kemudian beristirahat setelah latihan.")
  ],
  "membaca-cepat-4-ide-pokok-kalimat-topik": [
    activity("reading-main", "mcq", {question:"Baca pengumuman: The library will close at 3 p.m. on Friday for repairs. Please return books before then. The online catalogue will stay open. Apa ide pokoknya?",options:["Perpustakaan tutup pukul tiga pada Jumat karena perbaikan.","Katalog daring tidak dapat dipakai pada Jumat.","Semua buku harus dikembalikan setiap hari pukul tiga."]}, {correct:"Perpustakaan tutup pukul tiga pada Jumat karena perbaikan."},
      "Kalimat pertama menyatakan perubahan layanan dan alasannya. Batas pengembalian serta katalog daring adalah detail pendukung, bukan gagasan utama yang menggantikan penutupan perpustakaan.",{
        "Perpustakaan tutup pukul tiga pada Jumat karena perbaikan.":"Benar: ringkasan ini mencakup perubahan utama, hari, dan alasan tanpa menambahkan informasi baru.",
        "Katalog daring tidak dapat dipakai pada Jumat.":"Teks justru menyatakan katalog daring tetap tersedia. Pilihan ini bertentangan dengan detail pengumuman.",
        "Semua buku harus dikembalikan setiap hari pukul tiga.":"Teks hanya memberi batas waktu sebelum penutupan Jumat. Kata setiap hari memperluas informasi melebihi isi pengumuman."
      }),
    activity("reading-detail", "mcq", {question:"Pengumuman yang sama: The library will close at 3 p.m. on Friday for repairs. Please return books before then. The online catalogue will stay open. Mana detail yang mendukung tujuan pengumuman?",options:["Kapan buku perlu dikembalikan.","Sejarah pembangunan perpustakaan.","Jumlah buku yang dibeli tahun lalu."]}, {correct:"Kapan buku perlu dikembalikan."},
      "Batas pengembalian membantu pembaca bertindak sebelum perpustakaan tutup. Dua pilihan lain tidak disebutkan dalam pengumuman.",{
        "Kapan buku perlu dikembalikan.":"Benar: before then merujuk pada sebelum pukul tiga pada Jumat dan membantu pembaca merespons penutupan.",
        "Sejarah pembangunan perpustakaan.":"Pengumuman tidak membahas sejarah bangunan. Detail pendukung harus berasal dari teks, bukan dugaan yang masih berkaitan dengan topiknya.",
        "Jumlah buku yang dibeli tahun lalu.":"Jumlah pembelian buku tidak disebutkan dan tidak membantu menjelaskan perubahan layanan Jumat."
      }),
    activity("reading-final", "mcq", {question:"Pengumuman baru: The study group will meet online this week because Room 4 is being painted. The meeting still starts at 4 p.m. Check your email for the link. Pilih ringkasan paling tepat.",options:["Kelompok belajar pindah daring minggu ini; jam mulai tetap pukul empat.","Pertemuan dibatalkan karena semua ruangan ditutup.","Kelompok belajar selalu bertemu daring pada pukul empat."]}, {correct:"Kelompok belajar pindah daring minggu ini; jam mulai tetap pukul empat."},
      "Perubahan utama adalah tempat pertemuan minggu ini, sedangkan waktu tetap. Ringkasan yang baik tidak mengubah pindah daring menjadi dibatalkan dan tidak mengubah minggu ini menjadi selalu.",{
        "Kelompok belajar pindah daring minggu ini; jam mulai tetap pukul empat.":"Benar: ringkasan mencakup perubahan utama serta detail waktu yang tetap, dengan batas minggu ini.",
        "Pertemuan dibatalkan karena semua ruangan ditutup.":"Pertemuan tetap berlangsung secara daring. Teks hanya menyebut Room 4 sedang dicat, bukan semua ruangan ditutup.",
        "Kelompok belajar selalu bertemu daring pada pukul empat.":"Selalu terlalu luas. Pengumuman membatasi perubahan ke minggu ini dan tidak menyatakan kebiasaan pertemuan sebelumnya."
      })
  ]
};
export function canonicalArtifact(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalArtifact).join(",")}]`;
  if (value && typeof value === "object") {
    const row = value as Record<string, unknown>;
    return `{${Object.keys(row).sort().map(k => JSON.stringify(k) + ":" + canonicalArtifact(row[k])).join(",")}}`;
  }
  return JSON.stringify(value);
}
/** Hash the complete reviewed manifest + private keys, not only a mutable filename. */
export function revisionKeyVersion(manifest: unknown, activities: PrivateActivity[]) {
  const keys = activities.map((a, i) => ({ activity_id:a.id, ordinal:i+1, type:a.exercise.type,
    prompt:a.exercise.prompt, answer:a.exercise.answer, explanation:a.exercise.explanation_id,
    option_rationales:a.rationales, expected_display:gradeAnswer(a.exercise, {}).expected }));
  return createHash("sha256").update(canonicalArtifact({manifest, keys})).digest("hex");
}
export const keyVersion = (lesson: string, manifest: unknown) => revisionKeyVersion(manifest, PILOT_ACTIVITIES[lesson] ?? []);
