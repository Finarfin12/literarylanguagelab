import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(process.argv[2] || ".");
const { kalaDraft, kalaWordHref, kalaStarterHref } = await import(pathToFileURL(path.join(repo, "lib/kala-entry.ts")).href);

assert.equal(kalaDraft("x".repeat(301)).length, 300);
assert.equal(kalaDraft("\u0000A\nB\r\t\u007f\u0085"), "AB");
for (const value of [null, undefined, ["do not coerce"], 12]) assert.equal(kalaDraft(value), "");
// Plain text remains plain text, including HTML-looking input; rendering must escape it.
assert.equal(kalaDraft("<script>alert(1)</script>"), "<script>alert(1)</script>");
for (const value of ["", " \n ", null, [], "<>\u0001"]) assert.equal(kalaWordHref(value), "/lingowise");
const url = new URL(kalaWordHref("  rock & roll / café?#  "), "https://local.invalid");
assert.equal(url.origin, "https://local.invalid");
assert.equal(url.pathname, "/lingowise");
assert.equal(url.searchParams.get("konteks"), "kata:rock & roll / café?#");
assert.equal(url.searchParams.get("fokus"), "1");
assert.equal(new URL(kalaWordHref("a".repeat(61)), url).searchParams.get("konteks"), "kata:" + "a".repeat(60));
assert.equal(new URL(kalaWordHref("\n<word>\t"), url).searchParams.get("konteks"), "kata:word");
const starter = new URL(kalaStarterHref("Apa beda in, on, dan at?"), url);
assert.equal(starter.searchParams.get("tanya"), "Apa beda in, on, dan at?");
assert.equal(starter.searchParams.get("fokus"), "1");
assert.equal([...starter.searchParams].length, 2);
console.log("ok - bounded plain-text drafts; word trimming, limits and encoding; empty navigation; starter draft URL");
