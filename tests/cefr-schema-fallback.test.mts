// Jalankan pemuat server asli dengan kueri tiruan yang menolak kolom CEFR belum terpasang.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";
const repo = path.resolve(process.argv[2] ?? ".");
const realRequire = createRequire(path.join(repo, "package.json"));
function load(name: string): Record<string, (...args: unknown[]) => Promise<unknown>> {
  const filename = path.join(repo, name + ".ts");
  const code = ts.transpileModule(fs.readFileSync(filename, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const module = { exports: {} };
  new Function("require", "module", "exports", code)((id: string) => id === "server-only" ? {} : id.startsWith("@/") ? load(id.slice(2)) : realRequire(id), module, module.exports);
  return module.exports as ReturnType<typeof load>;
}
const study = load("lib/study-server");
const course = load("lib/course-server");
for (const code of ["42703", "42P01", "PGRST204", "PGRST205"]) {
  const calls: string[] = [];
  const db = { from(table: string) {
    let columns = "";
    let single = false;
    const result = () => {
      calls.push(`${table}:${columns}`);
      const expanded = /cefr_kind|cefr_ref_level/.test(columns) || table === "study_lessons" && /cefr_level/.test(columns);
      if (expanded) return { data: null, error: { code, message: "kolom CEFR belum tersedia" } };
      const row = { slug: "contoh", title: "Contoh", stage: "fondasi", subject_slug: "contoh", sort_order: 1, status: "published", body_md: "Isi tetap.", steps: [], cefr_level: table === "course_units" ? "A0" : undefined };
      return { data: single ? row : [row], error: null };
    };
    const query = { select(value: string) { columns = value; return query; }, order() { return query; }, eq() { return query; }, maybeSingle() { single = true; return query; }, then(resolve: (value: unknown) => unknown) { return Promise.resolve(result()).then(resolve); } };
    return query;
  } };
  const lesson = await study.loadLesson(db, "contoh") as { available: boolean; lesson: { body_md: string; cefr: unknown } };
  assert.equal(lesson.available, true);
  assert.equal(lesson.lesson.body_md, "Isi tetap.");
  assert.equal(lesson.lesson.cefr, null);
  const index = await study.loadStudyIndex(db) as { available: boolean; lessons: { cefr_level: unknown }[] };
  assert.equal(index.available, true);
  assert.equal(index.lessons[0].cefr_level, null);
  const units = await course.loadUnits(db) as { available: boolean; units: { cefr: unknown; cefr_level: string }[] };
  assert.equal(units.available, true);
  assert.equal(units.units[0].cefr, null);
  assert.equal(units.units[0].cefr_level, "A0");
  const unit = await course.loadUnit(db, "contoh") as { available: boolean; unit: { cefr: unknown } };
  assert.equal(unit.available, true);
  assert.equal(unit.unit.cefr, null);
  assert.equal(calls.length, 9); // empat kueri diperluas + empat fallback + satu study_subjects
  console.log(`LULUS ${code}: pemuat pelajaran, indeks, daftar unit, satu unit kembali ke kueri lama.`);
}
