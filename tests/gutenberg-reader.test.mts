import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
const repo = path.resolve(process.argv[2] ?? ".");
const load = (p: string) => import(pathToFileURL(path.join(repo, p)).href);
const errors = await load("lib/reader-load-error.ts");
const { validateGutenbergText } = await load("lib/gutenberg-text-validation.ts");
const { buildReadableBlocks } = await load("lib/book-blocks.ts");
let count = 0;
function test(name: string, fn: () => void) { fn(); count++; console.log(`ok - ${name}`); }
test("temporary typed errors permit manual retry, pending refuses duplicate", () => {
  const e = errors.readerResponseError(504, { code: "DEADLINE_EXCEEDED", canRetry: true, error: "secret exception" }, null, 1000);
  assert.equal(e.message, errors.BOOK_LOAD_MESSAGE); assert.equal(errors.mayRetry(e, false, 1000), true); assert.equal(errors.mayRetry(e, true, 1000), false);
});
test("permanent errors and server canRetry=false suppress retry", () => {
  for (const code of ["BOOK_NOT_FOUND", "INVALID_TEXT", "UPSTREAM_FORBIDDEN", "TEXT_TOO_LARGE", "INVALID_URL"]) assert.equal(errors.mayRetry(errors.readerResponseError(502, { code, canRetry: true }, null), false), false);
  assert.equal(errors.readerResponseError(502, { code: "UPSTREAM_UNAVAILABLE", canRetry: false }, null).canRetry, false);
});
test("429 waits full Retry-After; unknown wait never auto-unlocks", () => {
  const e = errors.readerResponseError(429, { code: "RATE_LIMITED", canRetry: true }, "2", 1000);
  assert.equal(errors.mayRetry(e, false, 2999), false); assert.equal(errors.mayRetry(e, false, 3000), true);
  for (const h of [null, "nonsense", "-1", "1.5", "999999999999999999999999"]) assert.equal(errors.mayRetry(errors.readerResponseError(429, {}, h, 0), false, 999999), false);
});
test("HTTP-date Retry-After, zero and malformed date", () => {
  assert.equal(errors.retryAfterAt("Thu, 01 Jan 1970 00:00:02 GMT", 1000), 2000);
  assert.equal(errors.retryAfterAt("0", 1000), 1000);
  assert.equal(errors.retryAfterAt("Thu, 01 Jan 1970 00:00:02 GMT", 3000), null);
  assert.equal(errors.retryAfterAt("Fri, 01 Jan 1970 00:00:02 GMT", 1000), null);
});
test("non-JSON platform errors get safe Indonesian fallback", () => {
  const e = errors.readerResponseError(504, null, null);
  assert.equal(e.code, "UPSTREAM_UNAVAILABLE"); assert.equal(e.canRetry, true);
});
const header1400 = fs.readFileSync(path.join(repo, "tests/fixtures/gutenberg/1400-header.txt"), "utf8");
test("saved official header with synthetic legacy by-Author markers", () => {
  const text = header1400.replace("EBOOK GREAT EXPECTATIONS ***", "EBOOK GREAT EXPECTATIONS, by Charles Dickens ***") + "\n\nSynthetic body.\n\n*** END OF THIS PROJECT GUTENBERG EBOOK GREAT EXPECTATIONS, by Charles Dickens ***";
  assert.equal(validateGutenbergText(text, "1400", false).title, "Great Expectations");
  assert.deepEqual(buildReadableBlocks(text), [{ type: "paragraph", text: "Synthetic body." }]);
});
const synthetic = (id = "999", title = "A Synthetic Book", author = "Fixture Writer") => `Title: ${title}\nAuthor: ${author}\nRelease date: fixture [eBook #${id}]\nLanguage: English\n\n*** START OF THE PROJECT GUTENBERG EBOOK ${title}, by ${author} ***\n\nSynthetic body.\n\n*** END OF THE PROJECT GUTENBERG EBOOK ${title}, by ${author} ***`;
test("synthetic indented multiline header and wrapped marker title", () => {
  const text = synthetic().replace("Title: A Synthetic Book", "Title: A Synthetic\n  Book").replaceAll("EBOOK A Synthetic Book", "EBOOK A Synthetic\n Book");
  assert.equal(validateGutenbergText(text, "999", false).title, "A Synthetic Book"); assert.equal(buildReadableBlocks(text)[0].text, "Synthetic body.");
});
test("compatibility still refuses wrong ID/author/edition and missing markers", () => {
  for (const text of [synthetic("998"), synthetic().replaceAll("EBOOK A Synthetic Book", "EBOOK A Different Edition"), synthetic().replaceAll(", by Fixture Writer", ", by Another Writer"), synthetic().split("*** END OF")[0]]) assert.throws(() => validateGutenbergText(text, "999", false), { code: "INVALID_TEXT" });
});
test("metadata remains partial without end marker; mismatched ID still refused", () => {
  assert.equal(validateGutenbergText(header1400, "1400", true).title, "Great Expectations");
  assert.throws(() => validateGutenbergText(header1400.replace("#1400", "#48023"), "1400", true), { code: "INVALID_TEXT" });
});
console.log(`${count} reader error/compatibility scenarios PASS; fixtures only, no external network or DB.`);
