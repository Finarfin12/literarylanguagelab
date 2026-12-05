// Uji A7 (anti-slop, S1-S17): pola yang dihapus tidak boleh kembali di layar pengguna PR A. Jalankan:
//   node --no-warnings tests/antislop-a7.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const repo = path.resolve(process.argv[2] ?? ".");
const read = (p: string) => fs.readFileSync(path.join(repo, p), "utf8");

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

// Layar pengguna yang disentuh PR A (admin dan alat lain tidak diubah)
const SCREENS = [
  "components/Sidebar.tsx",
  "app/(dashboard)/menu/page.tsx",
  "components/baca/RakBacaan.tsx",
  "components/library/TextLibrary.tsx",
  "components/kata/KataTabs.tsx",
  "app/(dashboard)/kata/grammar/page.tsx",
  "app/(dashboard)/kata/teks/page.tsx",
  "app/(dashboard)/dashboard/page.tsx",
  "components/baca/BookSearch.tsx",
  "app/(dashboard)/gutenberg/[id]/page.tsx",
  "app/(dashboard)/onboarding/page.tsx",
  "components/kata/VocabHubView.tsx",
  "components/belajar/LearningMapView.tsx",
  "components/belajar/StatusMark.tsx",
  "components/study/LessonActions.tsx",
  "app/(dashboard)/modul/[subject]/[lesson]/page.tsx",
  "components/learn/NextLesson.tsx",
  "components/tour/Tour.tsx",
  "components/wotd/WotdCard.tsx",
];

test("S4 Sparkles tidak dipakai di layar pengguna PR A", () => {
  for (const f of SCREENS) assert.ok(!/\bSparkles\b/.test(read(f)), `${f} masih memakai Sparkles`);
});

test("S5 tidak ada ArrowRight di layar pengguna PR A (chevron hanya untuk baris/kartu yang membuka halaman)", () => {
  for (const f of SCREENS) assert.ok(!/\bArrowRight\b/.test(read(f)), `${f} masih memakai ArrowRight`);
  assert.ok(!/[→]/.test(read("components/belajar/LearningMapView.tsx").replace(/Tes Naik Level → \{g\.target\}/, "")));
});

test("S3 tidak ada label kapital renggang di layar pengguna PR A", () => {
  for (const f of SCREENS) {
    const src = read(f);
    assert.ok(!/uppercase[^"`]*tracking|tracking[^"`]*uppercase/.test(src), `${f} masih memakai uppercase + tracking`);
  }
  // Eyebrow yang mengulang judul halaman sudah dihapus
  const map = read("components/belajar/LearningMapView.tsx");
  assert.ok(!/<Eyebrow>Peta Belajar<\/Eyebrow>/.test(map));
  assert.ok(!/<Eyebrow>Modul Belajar<\/Eyebrow>/.test(map));
  assert.ok(!/<Eyebrow>Ruang belajar<\/Eyebrow>/.test(read("app/(dashboard)/dashboard/page.tsx")));
  assert.ok(!/<Eyebrow>Kata<\/Eyebrow>/.test(read("components/kata/VocabHubView.tsx")));
  assert.ok(!/Selamat datang/.test(read("app/(dashboard)/onboarding/page.tsx")));
  // BookSpine: judul penulis tanpa kapital renggang
  assert.ok(!/uppercase/.test(read("components/ui/primitives.tsx").split("export function BookSpine")[1].split("// ---------- Input")[0]));
});

test("S11 'LingoWise' tidak tampil di teks UI pengguna (rute dan API tetap)", () => {
  for (const f of ["components/Sidebar.tsx", "app/(dashboard)/menu/page.tsx",
  "components/baca/RakBacaan.tsx",
  "components/library/TextLibrary.tsx",
  "components/kata/KataTabs.tsx",
  "app/(dashboard)/kata/grammar/page.tsx",
  "app/(dashboard)/kata/teks/page.tsx", "lib/rooms.ts", "app/(dashboard)/help/page.tsx", "app/(dashboard)/lingowise/page.tsx", "components/lingowise/LingoWiseClient.tsx", "app/(dashboard)/history/page.tsx"]) {
    const src = read(f).replace(/import[^\n]*LingoWise[^\n]*\n/g, "").replace(/export default function LingoWise\w*/g, "").replace(/<LingoWiseClient \/>/g, "");
    assert.ok(!/LingoWise/.test(src), `${f} masih menyebut LingoWise`);
  }
  assert.match(read("components/Sidebar.tsx"), /Tanya Kala/);
  assert.match(read("components/Sidebar.tsx"), /href="\/lingowise"/);
  assert.match(read("lib/feature-search.ts"), /"\/lingowise": "tanya kala lingowise/); // masih bisa dicari dengan nama lama
});

test("S2 sampul gagal/kosong → BookSpine berjudul di semua tab, tanpa teks alt 'Cover'", () => {
  // Komponen bersama components/baca/BookCover.tsx (A4 K0): sama untuk OpenLibrary, Gutendex, Internet Archive, rak, dan Beranda
  const cover = read("components/baca/BookCover.tsx");
  assert.match(cover, /export default function BookCover/);
  assert.ok(cover.includes("onError={() => setFailed(true)}"));
  assert.ok(cover.includes("<BookSpine title={title}"));
  assert.ok(!/alt="Cover"/.test(cover));
  const page = read("components/baca/BookSearch.tsx");
  assert.ok(page.includes("<BookCover title={book.title} subtitle={book.author} coverUrl={book.coverUrl} />"));
});

test("S7-S9 Baca Buku: header rata kiri, Tabs bergaris bawah, tanpa slogan/badge/'Search'/'Anda'", () => {
  const page = read("components/baca/BookSearch.tsx");
  assert.match(page, /<Tabs<SearchProvider>/);
  assert.ok(!/rounded-full/.test(page.split("return (")[page.split("return (").length - 1]), "tidak ada pill di tampilan utama");
  assert.ok(!/text-center/.test(page.split("if (!mounted)")[1]), "header tidak di tengah");
  assert.ok(!/ujung jari/.test(page));
  assert.ok(!/>IA<|>OL<|"IA"|"OL"/.test(page));
  assert.ok(!/Search<|>Search|Baca Buku Full|lewat server aplikasi|ada cache|\bAnda\b/.test(page));
  assert.match(page, />Cari<\/Button>/);
  assert.match(page, />Baca<\/ButtonLink>/);
  assert.match(page, /Buku domain publik\. Sebagian hasil pindaian, mungkin ada salah ketik\./);
  assert.match(page, /rounded-control/); // kolom cari radius kontrol
});

test("S10 di /belajar hanya satu kotak cari: Sidebar menyembunyikan Cari fitur, TopActions tidak mengulang Cari", () => {
  assert.match(read("components/Sidebar.tsx"), /pathname !== "\/belajar" && \(/);
  assert.match(read("components/TopActions.tsx"), /className \? "flex" : "hidden"/);
  assert.match(read("components/belajar/LearningMapView.tsx"), /<MaterialSearchButton \/>/);
});

test("S13 ikon level/tahap di Peta berukuran 48 px (w-12 h-12)", () => {
  const map = read("components/belajar/LearningMapView.tsx");
  assert.match(map, /<LevelIcon level=\{lv\.code\} size=\{48\} className="w-12 h-12" \/>/);
  assert.match(map, /<StageIcon stage=\{st\.stage\} size=\{48\} className="w-12 h-12" \/>/);
});

test("S14 satu gaya status (A2): jalur berliku yang sama di Beranda dan panel Peta; daftar memakai StatusMark; tanpa Badge 'Sekarang'", () => {
  assert.match(read("components/belajar/PetaRak.tsx"), /<LearningPath/);
  assert.match(read("app/(dashboard)/dashboard/page.tsx"), /<LearningPath/);
  assert.match(read("components/belajar/LearningMapView.tsx"), /StatusMark/);
  assert.ok(!/<Badge>Sekarang<\/Badge>/.test(read("components/belajar/LearningMapView.tsx")));
});

test("S12 Beranda pemula: kartu Peta setengah lebar diganti daftar ringkas dari data + tautan teks", () => {
  const dash = read("app/(dashboard)/dashboard/page.tsx");
  assert.ok(!/title: "Lihat jalur belajarmu"/.test(dash));
  assert.match(dash, /Jalurmu di/);
  assert.match(dash, /Lihat Peta Belajar/);
  assert.match(dash, /pathWindow\(loaded\.path, 4\)/);
});

test("S15 Sidebar: 'Kata hari ini' dan tombol Pelajari memakai Button secondary", () => {
  const w = read("components/wotd/WotdCard.tsx");
  assert.match(w, /Kata hari ini/);
  assert.ok(!/Word of the Day<\/p>/.test(w));
  assert.match(w, /<Button type="button" variant="secondary" onClick=\{openPanel\}/);
});

test("S16 pose Kala per konteks: Beranda menyapa, Kata membaca (berpikir bila kosong), Onboarding menyapa, Peta membaca, kosong berpikir", () => {
  assert.match(read("app/(dashboard)/dashboard/page.tsx"), /<Kala pose="menyapa"/);
  assert.match(read("components/kata/VocabHubView.tsx"), /"berpikir" : "membaca"/);
  assert.match(read("app/(dashboard)/onboarding/page.tsx"), /<Kala pose="menyapa"/);
  assert.match(read("components/belajar/PetaRak.tsx"), /"merayakan" : "membaca"/);
  assert.match(read("components/belajar/LearningMapView.tsx"), /<Kala pose="berpikir"/);
});

test("teks UI baru: tanpa em dash, tanpa 'opsional'/'default'", () => {
  for (const f of SCREENS) {
    const src = read(f).split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    assert.ok(!/—/.test(src), `${f} berisi em dash`);
    assert.ok(!/\b(opsional|default)\b/i.test(src.replace(/default(?= (function|class))/g, "").replace(/export default/g, "")), `${f} berisi kata terlarang`);
  }
});

console.log(`\n${passed} lulus, 0 gagal`);
