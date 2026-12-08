import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const repo = path.resolve(process.argv[2] ?? ".");
const { scoreListeningDictation: score, isReportableListeningScore } = await import(pathToFileURL(path.join(repo, "lib/listening-score.ts")).href);
let passed = 0;
function test(name: string, run: () => void) { run(); passed++; console.log(`ok - ${name}`); }
const target = "one two three four five six seven eight nine ten";
test("repeated words no longer receive 200 or false 100", () => {
  assert.equal(score(target, Array(20).fill("one").join(" ")), 0);
  assert.equal(score(target, Array(10).fill("one").join(" ")), 10);
});
test("perfect, empty, wholly substituted, omitted, inserted, reordered", () => {
  assert.equal(score(target, target), 100);
  assert.equal(score(target, ""), 0);
  assert.equal(score("one two three", "a b c"), 0);
  assert.equal(score("one two three four", "one two three"), 75);
  assert.equal(score("one two three four", "one two extra three four"), 75);
  assert.equal(score("one two three four", "two one three four"), 50);
});
test("Unicode, punctuation, casing and repeated target words", () => {
  assert.equal(score("CAFÉ, can't! Ｈｅｌｌｏ", "cafe\u0301 can’t hello"), 100);
  assert.equal(score("very very good", "very good"), 67);
  assert.equal(score("well-known", "well known"), 100);
});
test("empty target is unscored and report guard rejects invalid numbers", () => {
  assert.equal(score("...", "answer"), null);
  assert.equal(score("", ""), null);
  for (const value of [null, NaN, Infinity, -1, 101]) assert.equal(isReportableListeningScore(value), false);
  assert.equal(isReportableListeningScore(0), true);
  assert.equal(isReportableListeningScore(100), true);
});
test("generated token pairs always finite and bounded when target exists", () => {
  let seed = 418;
  const next = () => (seed = (seed * 1664525 + 1013904223) >>> 0);
  for (let n = 0; n < 2000; n++) {
    const words = ["one", "two", "three", "é", "四"];
    const a = Array.from({ length: 1 + next() % 20 }, () => words[next() % words.length]).join(" ");
    const b = Array.from({ length: next() % 35 }, () => words[next() % words.length]).join(" ");
    const value = score(a, b);
    assert.ok(Number.isFinite(value) && value >= 0 && value <= 100);
  }
});

// Execute the real submit/upload/report closures, with state and transport isolated.
const require = createRequire(path.join(repo, "package.json"));
const ts: typeof import("typescript") = require("typescript");
const source = fs.readFileSync(path.join(repo, "app/(dashboard)/english-lab/listening-test/page.tsx"), "utf8");
const ast = ts.createSourceFile("page.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function extract(name: string) {
  let body = "";
  const visit = (node: import("typescript").Node) => { if (ts.isVariableDeclaration(node) && node.name.getText(ast) === name && node.initializer) body = node.initializer.getText(ast); ts.forEachChild(node, visit); };
  visit(ast);
  assert.ok(body, name);
  return ts.transpile(`(${body})`, { target: ts.ScriptTarget.ES2022 });
}
function submit(passage: string, answer: string, mode = "dictation", questions: unknown[] = []) {
  const result: { score?: number | null; reports: number[] } = { reports: [] };
  const ctx = { testData: { passage, questions }, mode, answers: {}, dictationAnswer: answer, showResults: false,
    scoreListeningDictation: score, setScore: (value: number | null) => result.score = value,
    reportScore: (value: number | null) => { if (isReportableListeningScore(value)) result.reports.push(value as number); }, setShowResults: () => {} };
  vm.runInNewContext(extract("submitQuiz"), ctx)(); return result;
}
test("actual submit respects token scoring and never reports manual/empty target", () => {
  assert.deepEqual(submit(target, Array(20).fill("one").join(" ")), { score: 0, reports: [0] });
  assert.deepEqual(submit("TRANSKRIP_TIDAK_TERSEDIA", "anything"), { score: null, reports: [] });
  assert.deepEqual(submit("", "anything"), { score: null, reports: [] });
  assert.deepEqual(submit("", "", "quiz", []), { score: null, reports: [] });
});
test("actual evidence reporter filters null/NaN/out-of-range before transport", () => {
  const requests: number[] = [];
  const report = vm.runInNewContext(extract("reportScore"), { isReportableListeningScore,
    fetch: (_: string, init: { body: string }) => { requests.push(JSON.parse(init.body).score); return Promise.resolve(); } });
  for (const value of [null, NaN, Infinity, -1, 101, 0, 100]) report(value);
  assert.deepEqual(requests, [0, 100]);
});
test("manual upload replaces an old transcript and resets previous result", () => {
  const captured: Record<string, unknown> = {};
  const ctx: Record<string, unknown> = { requestRef: { current: { abort() {} } }, requestGeneration: { current: 0 }, URL: { createObjectURL: () => "blob:fixture" } };
  for (const key of ["AudioUrl", "UploadedFileName", "Mode", "TestData", "Answers", "DictationAnswer", "Score", "ShowResults", "ReplayCount", "Loading"]) ctx[`set${key}`] = (value: unknown) => captured[key] = value;
  vm.runInNewContext(extract("handleFileUpload"), ctx)({ target: { files: [{ type: "audio/wav", name: "fixture.wav" }] } });
  assert.equal((captured.TestData as { passage: string }).passage, "TRANSKRIP_TIDAK_TERSEDIA");
  assert.equal(captured.Mode, "dictation"); assert.equal(captured.Score, null); assert.equal(captured.ShowResults, false);
});
console.log(`${passed} listening score/integration scenarios passed`);
