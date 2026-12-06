/* eslint-disable @typescript-eslint/no-explicit-any */
// Uji kutipan di buku ini (docs/v6/26 butir 2): batas kata, bentuk turunan, frasa, pengecualian kalimat sekarang, sebaran, bab/hal.
//   node --no-warnings tests/book-quotes.test.mts <path-repo>
import assert from "node:assert/strict";
import { setup } from "./helpers/setup.mts";

const { load } = await setup(process.argv[2]);
const q = await load("lib/book-quotes.ts");
const { paginate, chapterMarks } = await load("lib/reader-pages.ts");

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

const filler = (n: number) => Array.from({ length: n }, () => "word").join(" ") + ".";
const units = [
  { type: "heading", text: "Chapter One" },
  { type: "paragraph", text: "I wonder where she went. Mr. Holmes said nothing. It was a wonderful day." },
  { type: "paragraph", text: 'She wondered about it; "Wonder," he said, "is the beginning of wisdom." A wonderer walks.' },
  { type: "paragraph", text: filler(400) },
  { type: "paragraph", text: filler(400) },
  { type: "heading", text: "Chapter Two" },
  { type: "paragraph", text: "The wonders of the world are many. We stopped and he was stopping. They stopped it. Don't wonder-struck." },
  { type: "verse", text: "O wonder!\nHow many goodly creatures are there here" },
];
const pages = paginate(units);
const chapters = chapterMarks(units, pages);

test("kata tunggal: batas kata, tanpa beda huruf, bentuk turunan (-s, -ed, -er); 'wonderful' tidak cocok", () => {
  const r = q.findQuotes(units, pages, chapters, "wonder", { limit: 50 });
  const texts = r.items.map((i: any) => i.text);
  assert.ok(texts.some((t: string) => t.startsWith("I wonder where")));
  assert.ok(texts.some((t: string) => t.includes("wondered about")), "turunan -ed");
  assert.ok(texts.some((t: string) => t.includes('"Wonder,"')), "huruf besar dan tanda petik");
  assert.ok(texts.some((t: string) => t.includes("wonders of the world")), "turunan -s");
  assert.ok(!texts.some((t: string) => t.includes("wonderful")), "wonderful bukan wonder");
  assert.ok(texts.some((t: string) => t.includes("wonderer")), "turunan -er");
});
test("singkatan Mr. tidak memecah kalimat", () => {
  const s = q.splitSentences("Mr. Holmes said nothing. It was fine!");
  assert.deepEqual(s.map((x: any) => x.text), ["Mr. Holmes said nothing.", "It was fine!"]);
});
test("bentuk turunan: ganda konsonan, y→i, buang e", () => {
  assert.ok(q.wordForms("stop").includes("stopped"));
  assert.ok(q.wordForms("stop").includes("stopping"));
  assert.ok(q.wordForms("carry").includes("carried"));
  assert.ok(q.wordForms("make").includes("making"));
  assert.ok(q.wordForms("make").includes("makes"));
});
test("forms dari core_words ikut dicocokkan", () => {
  const r = q.findQuotes([{ type: "paragraph", text: "She went home. They go away." }], [{ start: 0, end: 1 }], [], "go", { forms: ["went"], limit: 9 });
  assert.equal(r.total, 2);
});
test("frasa: cocok frasa utuh, spasi bebas, bukan salah satu kata", () => {
  const u = [{ type: "paragraph", text: "He took   care of it. Care was needed. Take care now." }];
  const r = q.findQuotes(u, [{ start: 0, end: 1 }], [], "take care", { limit: 9 });
  assert.equal(r.total, 1);
  assert.equal(r.items[0].text, "Take care now.");
});
test("kalimat yang sedang dibaca dikecualikan (di blok yang sama), kemunculan lain tetap dihitung", () => {
  const all = q.findQuotes(units, pages, chapters, "wonder", { limit: 50 });
  const cur = q.findQuotes(units, pages, chapters, "wonder", { limit: 50, exclude: "I wonder where she went.", excludeBlockIndex: 1 });
  assert.equal(cur.total, all.total - 1);
  assert.ok(!cur.items.some((i: any) => i.text === "I wonder where she went."));
});
test("jumlah total dilaporkan walau yang ditampilkan dibatasi 5 dan tersebar (bukan 5 pertama)", () => {
  const many = Array.from({ length: 30 }, (_, i) => ({ type: "paragraph", text: `Line ${i} has the gloom inside.` }));
  const pg = paginate(many);
  const r = q.findQuotes(many, pg, [], "gloom", { limit: 5 });
  assert.equal(r.total, 30);
  assert.equal(r.items.length, 5);
  const idx = r.items.map((i: any) => i.blockIndex);
  assert.equal(idx[0], 0);
  assert.equal(idx[4], 29);
  assert.ok(idx[1] > 4, "tidak berturut-turut: " + idx.join(","));
});
test("Muat lagi: skip kunci yang sudah tampil, tanpa duplikat", () => {
  const many = Array.from({ length: 12 }, (_, i) => ({ type: "paragraph", text: `Row ${i} shows gloom.` }));
  const pg = paginate(many);
  const a = q.findQuotes(many, pg, [], "gloom", { limit: 5 });
  const b = q.findQuotes(many, pg, [], "gloom", { limit: 5, skip: new Set(a.items.map((i: any) => i.key)) });
  const keys = new Set([...a.items, ...b.items].map((i: any) => i.key));
  assert.equal(keys.size, 10);
});
test("bab dan halaman benar (judul bab terdekat, Hal 1-based)", () => {
  const r = q.findQuotes(units, pages, chapters, "wonder", { limit: 50 });
  const first = r.items.find((i: any) => i.text.startsWith("I wonder"));
  assert.equal(first.chapter, "Chapter One");
  assert.equal(first.page, 1);
  const second = r.items.find((i: any) => i.text.includes("wonders of the world"));
  assert.equal(second.chapter, "Chapter Two");
  assert.ok(second.page > first.page);
});
test("bait puisi dipecah per baris", () => {
  const r = q.findQuotes(units, pages, chapters, "wonder", { limit: 50 });
  assert.ok(r.items.some((i: any) => i.text === "O wonder!"));
});
test("tanpa kemunculan: total 0; masukan kosong/aneh aman", () => {
  assert.equal(q.findQuotes(units, pages, chapters, "zeppelin").total, 0);
  assert.equal(q.findQuotes(units, pages, chapters, "   ").total, 0);
  assert.equal(q.findQuotes(units, pages, chapters, "(((").total, 0);
});
test("posisi pencocokan menunjuk kata di dalam kalimat", () => {
  const r = q.findQuotes(units, pages, chapters, "wonder", { limit: 50 });
  for (const it of r.items) assert.equal(it.text.slice(it.matchStart, it.matchEnd).toLowerCase().startsWith("wonder"), true);
});

console.log(`\n${passed} uji lulus`);
