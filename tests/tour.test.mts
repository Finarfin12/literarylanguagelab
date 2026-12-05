// Uji lib/tour.ts (U6; K26-K28) dan pemasangan tur. Jalankan:
//   node --no-warnings tests/tour.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] ?? ".");
const tour = await import(pathToFileURL(path.join(repo, "lib/tour.ts")).href);
const read = (p: string) => fs.readFileSync(path.join(repo, p), "utf8");

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

test("U6: lima langkah dengan urutan Peta → Lanjutkan → Baca → Kata → Tanya Kala", () => {
  assert.deepEqual(tour.TOUR_STEPS.map((s: { id: string }) => s.id), ["peta", "lanjutkan", "baca", "kata", "tanya"]);
  const first = tour.TOUR_STEPS[0];
  assert.match(first.text, /Peta Belajarmu/);
  assert.match(tour.TOUR_STEPS[1].text, /Lanjutkan/);
  assert.match(tour.TOUR_STEPS[3].text, /Kata/);
  for (const s of tour.TOUR_STEPS) assert.ok(s.targets.length > 0 && s.text.length > 10);
});

test("langkah 3 tidak menjanjikan tombol Alat sebelum panel Alat ada (jujur soal kemampuan)", () => {
  const baca = tour.TOUR_STEPS.find((s: { id: string }) => s.id === "baca");
  if (tour.READER_TOOLS_READY) assert.match(baca.text, /Alat/);
  else assert.ok(!/Alat/.test(baca.text));
});

test("U6: status done/skipped dibaca dari preferences; selain itu null", () => {
  assert.equal(tour.tourStatus({ tour_v6: "done" }), "done");
  assert.equal(tour.tourStatus({ tour_v6: "skipped" }), "skipped");
  for (const v of [{}, null, undefined, "done", 5, { tour_v6: "x" }, { tour_v6: true }, []]) assert.equal(tour.tourStatus(v), null, JSON.stringify(v));
  assert.equal(tour.TOUR_PREF_KEY, "tour_v6");
});

test("mergeTourStatus menambah status tanpa menghapus kunci preferensi lain, tanpa mengubah masukan", () => {
  const prefs = { reading: { font_size: 18 }, display: { high_contrast: true } };
  const merged = tour.mergeTourStatus(prefs, "done");
  assert.deepEqual(merged, { reading: { font_size: 18 }, display: { high_contrast: true }, tour_v6: "done" });
  assert.deepEqual(prefs, { reading: { font_size: 18 }, display: { high_contrast: true } });
  assert.deepEqual(tour.mergeTourStatus(null, "skipped"), { tour_v6: "skipped" });
  assert.deepEqual(tour.mergeTourStatus([1, 2], "done"), { tour_v6: "done" });
  assert.equal(tour.mergeTourStatus({ tour_v6: "skipped" }, "done").tour_v6, "done");
});

test("tourEligible: otomatis hanya untuk akun yang baru onboarding dan belum selesai/melewati tur", () => {
  const now = Date.parse("2026-12-05T00:00:00Z");
  const days = (d: number) => new Date(now - d * 86_400_000).toISOString();
  assert.equal(tour.tourEligible({ preferences: {}, onboardedAt: days(1), now }), true);
  assert.equal(tour.tourEligible({ preferences: null, onboardedAt: days(14), now }), true);
  assert.equal(tour.tourEligible({ preferences: {}, onboardedAt: days(15), now }), false);
  assert.equal(tour.tourEligible({ preferences: { tour_v6: "done" }, onboardedAt: days(1), now }), false);
  assert.equal(tour.tourEligible({ preferences: { tour_v6: "skipped" }, onboardedAt: days(1), now }), false);
  assert.equal(tour.tourEligible({ preferences: {}, onboardedAt: null, now }), false);
  assert.equal(tour.tourEligible({ preferences: {}, onboardedAt: "bukan tanggal", now }), false);
  assert.equal(tour.tourEligible({ preferences: {}, onboardedAt: days(-30), now }), false);
  assert.equal(typeof tour.tourEligibleNow({}, new Date().toISOString()), "boolean");
  assert.equal(tour.tourEligibleNow({}, new Date().toISOString()), true);
});

test("U6: target hilang → langkah dilewati (bukan galat); HP dan desktop memakai target berbeda", () => {
  const all = tour.resolveSteps(() => true);
  assert.equal(all.length, 5);
  assert.equal(all[4].target, "tanya-kala"); // desktop: Sidebar
  assert.match(all[4].text, /di sini/);
  // HP: tanpa Sidebar, langkah terakhir menyorot tab Menu
  const mobile = tour.resolveSteps((n: string) => n !== "tanya-kala");
  assert.equal(mobile.length, 5);
  assert.equal(mobile[4].target, "nav-menu");
  assert.match(mobile[4].text, /Menu/);
  // Halaman tanpa Peta: dua langkah pertama dilewati
  assert.deepEqual(tour.resolveSteps((n: string) => n.startsWith("nav-")).map((s: { id: string }) => s.id), ["baca", "kata", "tanya"]);
  assert.deepEqual(tour.resolveSteps(() => false), []);
});

test("tur dimulai di Peta Belajar; mengulang lewat ?tur=1 dari Bantuan", () => {
  assert.equal(tour.isTourStartPath("/belajar"), true);
  assert.equal(tour.isTourStartPath("/belajar/"), true);
  assert.equal(tour.isTourStartPath("/belajar?tur=1"), true);
  assert.equal(tour.isTourStartPath("/dashboard"), false);
  assert.equal(tour.isTourStartPath("/belajarlagi"), false);
  assert.equal(tour.TOUR_REPLAY_PARAM, "tur");
  assert.match(read("app/(dashboard)/help/page.tsx"), /href="\/belajar\?tur=1"/);
});

test("K28 aksesibilitas: dialog modal, fokus ke gelembung, Esc = lewati, Tab terkunci, teks di aria-live, tombol >= 44px", () => {
  const src = read("components/tour/Tour.tsx");
  assert.match(src, /role="dialog"/);
  assert.match(src, /aria-modal="true"/);
  assert.match(src, /aria-live="polite"/);
  assert.match(src, /e\.key === "Escape"/);
  assert.match(src, /e\.key === "Tab"/);
  assert.match(src, /primaryRef\.current\?\.focus/);
  assert.match(src, /Lewati/);
  assert.match(src, /Berikutnya/);
  assert.match(src, /Selesai/);
  assert.match(src, /min-h-\[44px\]/);
  assert.match(src, /prefers-reduced-motion: reduce/);
  // gelembung ditaruh di sisi layar yang lebih lega agar tidak menutup elemen yang disorot
  assert.match(src, /const below = /);
});

test("K27 status per akun: server action menyimpan ke profiles.preferences, bukan hanya localStorage", () => {
  const action = read("app/(dashboard)/belajar/tour-actions.ts");
  assert.match(action, /"use server"/);
  assert.match(action, /auth\.getUser\(\)/);
  assert.match(action, /mergeTourStatus/);
  assert.match(action, /from\("profiles"\)/);
  assert.match(action, /status !== "done" && status !== "skipped"/);
  const layout = read("app/(dashboard)/layout.tsx");
  assert.match(layout, /<Tour eligible=\{showTour\} \/>/);
  assert.match(layout, /tourEligibleNow/);
  // Pengaturan tidak menghapus kunci tour_v6 saat menyimpan
  assert.match(read("app/(dashboard)/settings/page.tsx"), /\.\.\.profile\.preferences/);
});

test("target sorotan ada di halaman: Peta, Lanjutkan, Baca, Kata, Menu, Tanya Kala", () => {
  assert.match(read("components/belajar/LearningMapView.tsx"), /data-tour="peta"/);
  assert.match(read("components/belajar/LearningMapView.tsx"), /tour="lanjutkan"/);
  assert.match(read("components/ui/primitives.tsx"), /data-tour=\{tour\}/);
  const nav = read("lib/primary-nav.ts");
  for (const t of ["nav-baca", "nav-kata", "nav-menu"]) assert.ok(nav.includes(t), t);
  assert.match(read("components/Sidebar.tsx"), /data-tour="tanya-kala"/);
  assert.match(read("components/MobileBottomNav.tsx"), /data-tour=\{item\.tour\}/);
});

console.log(`\n${passed} lulus, 0 gagal`);
