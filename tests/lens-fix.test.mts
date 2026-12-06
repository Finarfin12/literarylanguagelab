/* eslint-disable @typescript-eslint/no-explicit-any */
// Uji perbaikan lensa (docs/v6/26): aturan bahasa, alias, parse aman, Datamuse mapper, cache key, prompt, dan
// tiga bug dengan respons sintetis (konteks tertinggal, respons lama menimpa kata baru, pesan galat tersimpan).
//   node --no-warnings tests/lens-fix.test.mts <path-repo>
import assert from "node:assert/strict";
import { setup } from "./helpers/setup.mts";

const { load } = await setup(process.argv[2]);
const lenses = await load("lib/lenses.ts");
const lang = await load("lib/lens-language.ts");
const safe = await load("lib/lens-safe.ts");
const dm = await load("lib/datamuse.ts");
const cache = await load("lib/lens-cache.ts");
const prompts = await load("lib/lens-prompts.ts");
const st = await load("lib/lens-state.ts");

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

// ---- susunan ----
test("4 kelompok dan 11 lensa, label Indonesia, id unik", () => {
  assert.equal(lenses.LENS_GROUPS.length, 4);
  assert.equal(lenses.LENSES.length, 11);
  assert.equal(new Set(lenses.LENSES.map((l: any) => l.id)).size, 11);
  for (const l of lenses.LENSES) assert.ok(lenses.LENS_GROUPS.some((g: any) => g.id === l.group));
  assert.deepEqual(lenses.LENS_GROUPS.map((g: any) => g.label), ["Makna", "Bunyi", "Asal & budaya", "Struktur"]);
  assert.equal(lenses.LENSES.find((l: any) => l.id === "book-quotes").label, "Kutipan di buku ini");
});
test("alias id lama diterima API", () => {
  assert.equal(lenses.resolveLensId("dictionary"), "literary-focus");
  assert.equal(lenses.resolveLensId("synonyms"), "nuance");
  assert.equal(lenses.resolveLensId("time-traveler"), "etymology");
  assert.equal(lenses.resolveLensId("lyricism"), "sentence-sound");
  assert.equal(lenses.resolveLensId("metaphors"), "sentence-idioms");
  assert.equal(lenses.resolveLensId("quote"), "literary-focus", "Quote lama tidak lagi mengarang kutipan");
  assert.equal(lenses.resolveLensId("grammar"), "grammar");
  for (const old of Object.keys(lenses.LENS_ALIASES)) assert.ok(prompts.LENS_PROMPTS[lenses.resolveLensId(old)], old);
});
test("relevansi: frasa panjang meredupkan Rima/Pelafalan; kata tugas meredupkan Budaya/Asal; kata tugas membuka Grammar", () => {
  assert.equal(lenses.lensRelevance("rhyme", "once upon a time there").dim, true);
  assert.equal(lenses.lensRelevance("rhyme", "gloom").dim, false);
  assert.equal(lenses.lensRelevance("cultural", "the").dim, true);
  assert.equal(lenses.lensRelevance("etymology", "of").dim, true);
  assert.equal(lenses.lensRelevance("cultural", "excalibur").dim, false);
  assert.equal(lenses.lensRelevance("grammar", "the").dim, false);
  assert.equal(lenses.initialLens("the"), "grammar");
  assert.equal(lenses.initialLens("gloom"), "literary-focus");
});

// ---- aturan bahasa ----
test("lensLanguageRule: A1/A2 Indonesia, B1 campur, B2+ Inggris; Translate selalu Indonesia; preferensi eksplisit menang", () => {
  assert.match(lang.lensLanguageRule("A1", "auto", "literary-focus"), /simple Indonesian/);
  assert.match(lang.lensLanguageRule("B1", "auto", "nuance"), /Mix Indonesian and simple English/);
  assert.match(lang.lensLanguageRule("B2", "auto", "grammar"), /clear English/);
  assert.match(lang.lensLanguageRule("B2", "id", "grammar"), /Indonesian/, "pref id menang atas level B2");
  assert.match(lang.lensLanguageRule("A1", "en", "grammar"), /clear English/, "pref en menang atas level A1");
  assert.match(lang.lensLanguageRule("C1", "en", "translate"), /Indonesian/, "Translate selalu Indonesia");
  assert.match(lang.lensLanguageRule(null, "auto", "grammar"), /Indonesian/, "level tak diketahui → Indonesia");
});
test("normalizeLanguagePref: hanya id/en eksplisit; selain itu ikut level", () => {
  assert.equal(lang.normalizeLanguagePref("id"), "id");
  assert.equal(lang.normalizeLanguagePref("en"), "en");
  assert.equal(lang.normalizeLanguagePref("auto"), "auto");
  assert.equal(lang.normalizeLanguagePref(undefined), "auto");
  assert.equal(lang.normalizeLanguagePref("fr"), "auto");
});
test("kunci bahasa cache: level berbeda, pref berbeda → kunci berbeda; Translate tetap", () => {
  assert.notEqual(lang.lensLanguageKey("A1", "auto", "grammar"), lang.lensLanguageKey("B2", "auto", "grammar"));
  assert.notEqual(lang.lensLanguageKey("A1", "en", "grammar"), lang.lensLanguageKey("A1", "id", "grammar"));
  assert.equal(lang.lensLanguageKey("A1", "auto", "translate"), lang.lensLanguageKey("C1", "en", "translate"));
});
test("prompt lensa tidak menyebut bahasa sendiri (kecuali terjemahan/simplify/pictionary)", () => {
  for (const [mode, text] of Object.entries(prompts.LENS_PROMPTS) as [string, string][]) {
    if (prompts.LANGUAGE_EXEMPT_MODES.has(mode)) continue;
    assert.ok(!/Indonesian/.test(text), `${mode} menyebut Indonesian`);
    assert.ok(!/BOTH|both English/i.test(text), `${mode} menyebut dua bahasa`);
    assert.ok(!/in English|clear English/i.test(text), `${mode} menyebut English sebagai bahasa jawaban`);
  }
  assert.match(prompts.LENS_PROMPTS["literary-focus"], /RINGKAS:/);
  assert.match(prompts.LENS_PROMPTS["compare-usage"], /ONLY the sentences provided/);
  assert.ok(prompts.LENS_PROMPTS["sentence-sound"]);
});

// ---- parse aman (P0) ----
test("parseSemanticMap: JSON bagus, JSON dibungkus teks, rusak, bukan JSON, null, simpul tanpa id", () => {
  const good = '{"nodes":[{"id":"gloom","kind":"center"},{"id":"dark","kind":"synonym"}],"links":[{"source":"gloom","target":"dark","kind":"synonym"}]}';
  assert.equal(safe.parseSemanticMap(good).nodes.length, 2);
  assert.equal(safe.parseSemanticMap("Here you go:\n" + good + "\nthanks").links.length, 1);
  assert.equal(safe.parseSemanticMap("{ rusak"), null);
  assert.equal(safe.parseSemanticMap("Terjadi kesalahan saat menganalisis kata."), null);
  assert.equal(safe.parseSemanticMap(null), null);
  assert.equal(safe.parseSemanticMap(undefined), null);
  assert.equal(safe.parseSemanticMap('{"nodes":[{"x":1},{"id":""}]}'), null);
  assert.equal(safe.parseSemanticMap('{"nodes":"nope"}'), null);
  const dangling = safe.parseSemanticMap('{"nodes":[{"id":"a"}],"links":[{"source":"a","target":"zz"}]}');
  assert.equal(dangling.links.length, 0, "tautan ke simpul yang tidak ada dibuang");
});
test("parseCollocations: larik string, objek phrase, rusak, duplikat", () => {
  assert.deepEqual(safe.parseCollocations('["bitter cold","bitter cold","deep gloom"]'), ["bitter cold", "deep gloom"]);
  assert.deepEqual(safe.parseCollocations('[{"phrase":"cast a spell"}]'), ["cast a spell"]);
  assert.equal(safe.parseCollocations("Terjadi kesalahan saat menganalisis kata."), null);
  assert.equal(safe.parseCollocations("[1,2,3]"), null);
  assert.equal(safe.parseCollocations("[rusak"), null);
});
test("pesan galat dibedakan: 429, 503, lainnya, tidak valid", () => {
  assert.match(safe.lookupErrorMessage(safe.lookupErrorKind(429)), /Batas pemakaian/);
  assert.match(safe.lookupErrorMessage(safe.lookupErrorKind(503)), /tidak tersedia/);
  assert.match(safe.lookupErrorMessage(safe.lookupErrorKind(500)), /Terjadi kesalahan/);
  assert.equal(safe.lookupErrorMessage("invalid"), "Hasil tidak bisa ditampilkan. Coba lagi.");
});

// ---- viewFromLookup: respons rusak tidak melempar ----
test("viewFromLookup: peta/kolokasi rusak → pesan + bisa dicoba lagi, tidak melempar; 429/503 dibedakan", () => {
  let r = st.viewFromLookup("semantic-map", 200, { result: "bukan json" });
  assert.equal(r.ok, false);
  assert.equal(r.message, "Hasil tidak bisa ditampilkan. Coba lagi.");
  r = st.viewFromLookup("collocations", 200, { result: "Terjadi kesalahan saat menganalisis kata." });
  assert.equal(r.ok, false);
  assert.equal(st.viewFromLookup("grammar", 429, { error: "x" }).message.includes("Batas pemakaian"), true);
  assert.equal(st.viewFromLookup("grammar", 503, {}).message.includes("tidak tersedia"), true);
  assert.equal(st.viewFromLookup("grammar", 500, null).ok, false);
  assert.equal(st.viewFromLookup("grammar", 200, null).ok, false);
  assert.equal(st.viewFromLookup("grammar", 200, { result: "   " }).ok, false);
  const ok = st.viewFromLookup("semantic-map", 200, { result: '{"nodes":[{"id":"a"}],"links":[]}' });
  assert.equal(ok.ok, true);
  assert.equal(ok.view.source, "ai-estimate", "AI untuk lensa data diberi label perkiraan");
});
test("viewFromLookup: Fokus sastra membawa brief; fonetik datamuse vs perkiraan AI", () => {
  const f = st.viewFromLookup("literary-focus", 200, { result: "isi", brief: "Rasa suram." });
  assert.equal(f.view.brief, "Rasa suram.");
  assert.equal(f.view.source, "ai");
  assert.equal(st.viewFromLookup("phonetics", 200, { result: "x", ipa: "wˈʌndɝ" }).view.source, "datamuse");
  assert.equal(st.viewFromLookup("phonetics", 200, { result: "x", ipa: null }).view.source, "ai-estimate");
});

// ---- Datamuse ----
test("sanitizeLexiconWord menolak karakter berbahaya; path memakai parameter resmi", () => {
  assert.equal(dm.sanitizeLexiconWord("Wonder"), "wonder");
  assert.equal(dm.sanitizeLexiconWord("a&max=1000"), null);
  assert.equal(dm.sanitizeLexiconWord("x".repeat(61)), null);
  assert.equal(dm.sanitizeLexiconWord("don't"), "don't");
  assert.deepEqual(dm.lexiconPaths("pronunciation", "wonder"), ["/words?sp=wonder&md=r&ipa=1&max=3"]);
  assert.ok(dm.lexiconPaths("rhyme", "wonder")[0].includes("rel_rhy=wonder"));
  assert.ok(dm.lexiconPaths("rhyme", "wonder")[1].includes("rel_nry=wonder"));
  assert.ok(dm.lexiconPaths("collocations", "gloom").some((p: string) => p.includes("rel_jjb=gloom")));
  assert.ok(dm.lexiconPaths("collocations", "gloom").some((p: string) => p.includes("rel_jja=gloom")));
  const sem = dm.lexiconPaths("semantic", "gloom").join(" ");
  for (const k of ["ml=", "rel_syn=", "rel_ant=", "rel_trg="]) assert.ok(sem.includes(k), k);
  assert.ok(dm.lexiconPaths("pronunciation", "dark side").join("").includes("dark%20side"));
});
test("mapIpa hanya kata persis; kosong bila tidak ada tag", () => {
  const json = [{ word: "wonders", tags: ["ipa_pron:wˈʌndɝz"] }, { word: "wonder", tags: ["pron:W AH1 N D ER0 ", "ipa_pron:wˈʌndɝ"] }];
  assert.equal(dm.mapIpa(json, "wonder"), "wˈʌndɝ");
  assert.equal(dm.mapIpa([{ word: "zzz", tags: [] }], "zzz"), null);
  assert.equal(dm.mapIpa("rusak", "x"), null);
});
test("mapRhymes mengelompokkan per suku kata, tanpa kata itu sendiri dan duplikat", () => {
  const perfect = [{ word: "blunder", numSyllables: 2 }, { word: "thunder", numSyllables: 2 }, { word: "wonder", numSyllables: 2 }, { word: "under", numSyllables: 2 }, { word: "asunder", numSyllables: 3 }];
  const near = [{ word: "tender", numSyllables: 2 }, { word: "blunder", numSyllables: 2 }];
  const r = dm.mapRhymes(perfect, near, "wonder");
  assert.deepEqual(r.perfect.map((g: any) => g.syllables), [2, 3]);
  assert.ok(!r.perfect[0].words.includes("wonder"));
  assert.deepEqual(r.near[0].words, ["tender"], "blunder sudah di rima sempurna");
});
test("mapSemantic: simpul pusat + jenis hubungan, tanpa duplikat", () => {
  const g = dm.mapSemantic("gloom", [{ word: "dusk" }], [{ word: "dark" }, { word: "gloom" }], [{ word: "light" }], [{ word: "dark" }, { word: "shadow" }]);
  assert.equal(g.nodes[0].kind, "center");
  assert.equal(g.nodes.find((n: any) => n.id === "dark").kind, "synonym");
  assert.equal(g.nodes.find((n: any) => n.id === "light").kind, "antonym");
  assert.equal(g.nodes.find((n: any) => n.id === "shadow").kind, "related");
  assert.equal(new Set(g.nodes.map((n: any) => n.id)).size, g.nodes.length);
  assert.ok(safe.parseSemanticMap(g), "keluaran mapper lolos parse aman");
});
test("viewFromLexicon: data kosong/rusak → null (jatuh ke AI berlabel perkiraan)", () => {
  assert.equal(st.viewFromLexicon("rhyme", "x", 200, { data: { perfect: [], near: [] } }), null);
  assert.equal(st.viewFromLexicon("rhyme", "x", 502, { error: "x" }), null);
  assert.equal(st.viewFromLexicon("collocations", "gloom", 200, { data: { adjectives: [], nouns: [] } }), null);
  assert.equal(st.viewFromLexicon("semantic-map", "x", 200, { data: { nodes: [{ id: "x", kind: "center" }], links: [] } }), null);
  const c = st.viewFromLexicon("collocations", "gloom", 200, { data: { adjectives: ["deep", "utter"], nouns: ["settled"] } });
  assert.deepEqual(c.phrases, ["deep gloom", "utter gloom", "gloom settled"]);
  assert.equal(c.source, "datamuse");
});

// ---- cache ----
test("kunci cache: kata dinormalkan, konteks, lensa, bahasa, versi prompt mengubah kunci; emoji per kata saja", () => {
  const base = { word: "Gloom", context: "A deep gloom.", lens: "grammar", languageKey: "level-B1", promptVersion: prompts.PROMPT_VERSION };
  const k = cache.lensCacheKey(base);
  assert.equal(k, cache.lensCacheKey({ ...base, word: "  gloom " }));
  assert.notEqual(k, cache.lensCacheKey({ ...base, context: "Another sentence." }));
  assert.notEqual(k, cache.lensCacheKey({ ...base, lens: "nuance" }));
  assert.notEqual(k, cache.lensCacheKey({ ...base, languageKey: "level-B2" }));
  assert.notEqual(k, cache.lensCacheKey({ ...base, promptVersion: "lens-v3" }), "versi prompt baru membatalkan cache lama");
  assert.equal(cache.lensCacheKey({ ...base, lens: "pictionary", context: "a" }), cache.lensCacheKey({ ...base, lens: "pictionary", context: "b", languageKey: "x" }));
  assert.equal(cache.isCacheable("Terjadi kesalahan saat menganalisis kata."), false);
  assert.equal(cache.isCacheable("  "), false);
  assert.equal(cache.isCacheable("ok"), true);
});

// ---- Simpan Kata ringkas ----
test("splitBrief dan definitionForSave: definisi ringkas, bukan seluruh Markdown atau galat", () => {
  const raw = "RINGKAS: Suasana muram yang pekat.\n\n## Makna\nPanjang sekali...";
  const s = safe.splitBrief(raw);
  assert.equal(s.brief, "Suasana muram yang pekat.");
  assert.ok(!s.body.includes("RINGKAS"));
  assert.equal(safe.definitionForSave({ brief: s.brief, body: s.body }), "Suasana muram yang pekat.");
  assert.equal(safe.definitionForSave({ brief: null, body: "## Judul\n**tebal** isi", error: false }), "Judul tebal isi");
  assert.equal(safe.definitionForSave({ body: "x", error: true }), null);
  assert.ok((safe.definitionForSave({ body: "a".repeat(900) }) as string).length <= 300);
});

// ---- tiga bug: kombinasi dengan respons sintetis ----
function run(actions: any[], from = st.initialLensState) {
  return actions.reduce((s: any, a: any) => st.lensReducer(s, a), from);
}
const okView = (text: string, brief: string | null = null) => ({ kind: "markdown", text, brief, source: "ai" });

test("BUG 2 respons lama tidak menimpa kata baru: respons kata A datang setelah pindah ke kata B", () => {
  let s = run([
    { type: "open", epoch: 1, word: "gloom", context: "A deep gloom.", lens: "literary-focus" },
    { type: "start", lens: "literary-focus", epoch: 1 },
    { type: "open", epoch: 2, word: "dusk", context: "At dusk they left.", lens: "literary-focus" },
    { type: "start", lens: "literary-focus", epoch: 2 },
  ]);
  // respons lambat kata A tiba lebih dulu daripada respons B
  s = run([{ type: "done", lens: "literary-focus", epoch: 1, view: okView("ARTI GLOOM", "gloom brief") }], s);
  assert.equal(s.entries["literary-focus"].status, "loading", "masih menunggu kata B");
  s = run([{ type: "done", lens: "literary-focus", epoch: 2, view: okView("ARTI DUSK", "dusk brief") }], s);
  assert.equal(s.entries["literary-focus"].view.text, "ARTI DUSK");
  // respons A yang terlambat sekali lagi pun tidak boleh menimpa
  s = run([{ type: "done", lens: "literary-focus", epoch: 1, view: okView("ARTI GLOOM") }, { type: "fail", lens: "literary-focus", epoch: 1, message: "galat lama" }], s);
  assert.equal(s.entries["literary-focus"].view.text, "ARTI DUSK");
  assert.equal(st.savableDefinition(s), "dusk brief");
});
test("BUG 1 konteks tertinggal: kata sama, kalimat konteks berbeda → hasil lama dibuang dan konteks baru dipakai", () => {
  let s = run([
    { type: "open", epoch: 1, word: "wonder", context: "I wonder where she went.", lens: "literary-focus" },
    { type: "done", lens: "literary-focus", epoch: 1, view: okView("verb: bertanya-tanya", "bertanya-tanya") },
    { type: "open", epoch: 2, word: "wonder", context: "The wonder of it all.", lens: "literary-focus" },
  ]);
  assert.equal(s.context, "The wonder of it all.");
  assert.deepEqual(s.entries, {}, "hasil dari kalimat lama tidak dipakai ulang");
  assert.equal(st.savableDefinition(s), null);
  // respons kalimat lama yang terlambat tidak masuk
  s = run([{ type: "done", lens: "literary-focus", epoch: 1, view: okView("verb: bertanya-tanya", "bertanya-tanya") }], s);
  assert.deepEqual(s.entries, {});
});
test("BUG 3 pesan galat tidak pernah tersimpan lewat Simpan Kata", () => {
  // Fokus sastra gagal (429) → tidak ada definisi yang bisa disimpan
  let s = run([
    { type: "open", epoch: 1, word: "gloom", context: "A deep gloom.", lens: "literary-focus" },
    { type: "start", lens: "literary-focus", epoch: 1 },
  ]);
  const built = st.viewFromLookup("literary-focus", 429, { error: "Batas" });
  assert.equal(built.ok, false);
  s = run([{ type: "fail", lens: "literary-focus", epoch: 1, message: built.message }], s);
  assert.equal(st.savableDefinition(s), null);
  // Galat di lensa lain (peta makna rusak) tidak mengubah definisi Fokus sastra yang sudah baik
  s = run([
    { type: "done", lens: "literary-focus", epoch: 1, view: okView("panjang", "Suasana muram.") },
    { type: "start", lens: "semantic-map", epoch: 1 },
    { type: "fail", lens: "semantic-map", epoch: 1, message: "Hasil tidak bisa ditampilkan. Coba lagi." },
  ], s);
  assert.equal(st.savableDefinition(s), "Suasana muram.");
  assert.ok(!String(st.savableDefinition(s)).includes("Hasil tidak bisa ditampilkan"));
  // Teks galat lama yang lolos sebagai body tetap tidak dianggap respons sah
  assert.equal(st.viewFromLookup("literary-focus", 200, { result: "" }).ok, false);
});
test("KOMBINASI tiga bug: kata A galat-lambat, pindah ke B dengan konteks baru, respons A basi datang, Simpan Kata hanya definisi B", () => {
  const s = run([
    { type: "open", epoch: 1, word: "gloom", context: "c1", lens: "literary-focus" },
    { type: "start", lens: "literary-focus", epoch: 1 },
    { type: "open", epoch: 2, word: "dusk", context: "c2", lens: "literary-focus" },
    { type: "start", lens: "literary-focus", epoch: 2 },
    { type: "fail", lens: "literary-focus", epoch: 1, message: "Terjadi kesalahan saat menganalisis kata. Coba lagi." },
    { type: "done", lens: "literary-focus", epoch: 2, view: okView("isi dusk", "Senja yang temaram.") },
    { type: "done", lens: "literary-focus", epoch: 1, view: okView("isi gloom", "gloom lama") },
  ]);
  assert.equal(s.word, "dusk");
  assert.equal(s.context, "c2");
  assert.equal(st.savableDefinition(s), "Senja yang temaram.");
});
test("lensa lain dalam epoch yang sama tidak saling menimpa; pilih lensa tidak menaikkan epoch", () => {
  const s = run([
    { type: "open", epoch: 1, word: "gloom", context: "c", lens: "literary-focus" },
    { type: "done", lens: "literary-focus", epoch: 1, view: okView("a", "A") },
    { type: "select", lens: "grammar" },
    { type: "done", lens: "grammar", epoch: 1, view: okView("g") },
    { type: "select", lens: "literary-focus" },
  ]);
  assert.equal(s.epoch, 1);
  assert.equal(s.entries["literary-focus"].view.text, "a");
  assert.equal(s.entries["grammar"].view.text, "g");
});

console.log(`\n${passed} uji lulus`);
