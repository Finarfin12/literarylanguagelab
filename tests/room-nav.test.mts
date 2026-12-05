// Uji helper navigasi ruang (docs/v6/20): hitungan sama dengan /menu, Komunitas hanya di "Lainnya", status buka/tutup, ruang aktif selalu terbuka.
//   node --no-warnings tests/room-nav.test.mts <path-repo>
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { setup } from "./helpers/setup.mts";

const { repo, load } = await setup(process.argv[2]);
const nav = await load("lib/room-nav.ts");
const rooms = await load("lib/rooms.ts");

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}
const menu: { name: string; path: string; description: string }[] = [];

test("Ruang I-III dan Koleksi saya (seperti /menu HP), tanpa Komunitas", () => {
  const r = nav.learningRoomNav(menu, true, true);
  assert.deepEqual(r.map((x: { slug: string }) => x.slug), ["belajar-dasar", "baca-sastra", "terjemah", "koleksi"]);
  assert.deepEqual(r.map((x: { eyebrow: string }) => x.eyebrow), ["Ruang I", "Ruang II", "Ruang III", "Koleksi saya"]);
  assert.equal(r[3].groupTitle, r[3].title, "Koleksi: eyebrow sama dengan judul, tidak diulang");
  assert.match(r[0].groupTitle, /^Ruang I · Belajar Bahasa Inggris$/);
});
test("hitungan = jumlah item unik yang dihitung /menu (path unik terlihat per ruang)", () => {
  for (const [course, study] of [[true, true], [false, false], [true, false], [false, true]] as const) {
    const r = nav.learningRoomNav(menu, course, study);
    for (const room of r) {
      const src = rooms.ROOMS.find((x: { slug: string }) => x.slug === room.slug);
      const expected = new Set((src.sections.flatMap((s: { paths: string[] }) => s.paths) as string[]).filter((p: string) => rooms.isPathVisible(p, course, study))).size;
      assert.equal(room.count, expected, `${room.slug} course=${course} study=${study}`);
      assert.equal(room.count, room.items.length);
      assert.equal(room.sections.flatMap((s: { items: unknown[] }) => s.items).length, room.count, "tidak ada item ganda antar seksi");
    }
  }
});
test("flag Kursus/Modul mati menyembunyikan /kursus dan /modul; menyala menampilkannya", () => {
  const off = nav.learningRoomNav(menu, false, false)[0].items.map((i: { path: string }) => i.path);
  const on = nav.learningRoomNav(menu, true, true)[0].items.map((i: { path: string }) => i.path);
  assert.ok(!off.includes("/kursus") && !off.includes("/modul"));
  assert.ok(on.includes("/kursus") && on.includes("/modul"));
});
test("ukuran ruang sesuai kondisi produksi (±20 / ±39 / ±14 dengan semua flag menyala)", () => {
  const r = nav.learningRoomNav(menu, true, true).map((x: { count: number }) => x.count);
  assert.ok(r[0] >= 18 && r[0] <= 24, `Ruang I=${r[0]}`);
  assert.ok(r[1] >= 30 && r[1] <= 45, `Ruang II=${r[1]}`);
  assert.ok(r[2] >= 10 && r[2] <= 18, `Ruang III=${r[2]}`);
});
test("Lainnya hanya berisi isi ruang Komunitas", () => {
  const more = nav.moreItems(menu, true, true).map((i: { path: string }) => i.path);
  const kom: string[] = rooms.ROOMS.find((x: { slug: string }) => x.slug === "komunitas").sections.flatMap((s: { paths: string[] }) => s.paths);
  assert.deepEqual(more, [...new Set(kom)]);
  const learning = new Set(nav.learningRoomNav(menu, true, true).flatMap((x: { items: { path: string }[] }) => x.items.map((i) => i.path)));
  // Komunitas tidak ikut dihitung di ruang belajar
  assert.ok(!nav.learningRoomNav(menu, true, true).some((r: { slug: string }) => r.slug === "komunitas") && learning.size > 0 && more.length > 0);
});
test("status buka/tutup: parse aman, ruang aktif selalu terbuka, bawaan tertutup", () => {
  assert.deepEqual(nav.parseRoomOpenState('{"baca-sastra":true,"x":"ya"}'), { "baca-sastra": true });
  assert.deepEqual(nav.parseRoomOpenState("bukan json"), {});
  assert.deepEqual(nav.parseRoomOpenState("[1,2]"), {});
  assert.deepEqual(nav.parseRoomOpenState(null), {});
  const r = nav.learningRoomNav(menu, true, true);
  const [, ii, iii] = r;
  assert.equal(nav.roomIsOpen(ii, "/dashboard", {}), false);
  assert.equal(nav.roomIsOpen(ii, "/dashboard", { "baca-sastra": true }), true);
  assert.equal(nav.roomIsOpen(ii, "/dashboard", { "baca-sastra": false }), false);
  const inIii = iii.items[0].path;
  assert.equal(nav.roomIsOpen(iii, inIii, { "terjemah": false }), true, "halaman aktif memaksa terbuka walau disimpan tertutup");
  assert.equal(nav.roomIsOpen(r[0], `/ruang/belajar-dasar`, {}), true);
  assert.equal(nav.roomIsOpen(r[0], inIii, {}), false);
  const koleksi = r[3];
  assert.equal(nav.roomIsOpen(koleksi, "/dashboard", {}), false, "Beranda tidak membuka Koleksi");
  assert.equal(nav.roomIsOpen(koleksi, "/vocabulary", {}), true);
  assert.equal(nav.SIDEBAR_ROOMS_KEY, "lll.sidebar.rooms");
});
test("Sidebar dan /menu memakai helper yang sama (angka tidak bisa beda)", () => {
  const sidebar = fs.readFileSync(path.join(repo, "components/Sidebar.tsx"), "utf8");
  const menuPage = fs.readFileSync(path.join(repo, "app/(dashboard)/menu/page.tsx"), "utf8");
  assert.match(sidebar, /learningRoomNav/);
  assert.match(menuPage, /learningRoomNav/);
  assert.match(sidebar, /moreItems/);
  assert.ok(!/ROOMS\.filter/.test(sidebar), "Sidebar tidak menghitung ruang sendiri");
  assert.match(sidebar, /sidebar-rail/);
});

console.log(`\n${passed} uji lulus`);
