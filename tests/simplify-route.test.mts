// Route dan adapter nyata; hanya auth, provider, dan transport Supabase yang dipalsukan.
import assert from "node:assert/strict";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import ts from "typescript";

const state = {
  calls: 0, limits: 0, pages: [] as number[], writes: 0, missing: false,
  outputs: [] as string[], cache: new Map<string, Record<string, unknown>>(),
  core: Array.from({ length: 2101 }, (_, i) => ({ word: i === 2100 ? "home" : i === 0 ? "go" : `unused${i}`, band: 1, forms: [] })),
};
Reflect.set(globalThis, "__levelRouteTest", state);
const dataModule = (s: string) => "data:text/javascript;base64," + Buffer.from(s).toString("base64");
const nextModule = dataModule(`export class NextResponse extends Response { static json(body, init) { return new NextResponse(JSON.stringify(body), { ...init, headers: { 'content-type':'application/json' } }); } }`);
const authModule = dataModule(`export async function requireUser() { return {user:{id:'test-user'}}; }`);
const mockModule = dataModule(`
const s=globalThis.__levelRouteTest;
export function getServiceClient(){return {from(table){let key;return {
 select(){return this},order(){return this},match(k){key=JSON.stringify(k);return this},
 async maybeSingle(){return s.missing?{error:{code:'42P01'}}:{data:s.cache.get(key)??null}},
 async range(from,to){s.pages.push(from);return {data:s.core.slice(from,to+1)}},
 async upsert(row){s.writes++; if(!s.missing)s.cache.set(JSON.stringify({text_hash:row.text_hash,level:row.level,rules_version:row.rules_version}),row);return {error:s.missing?{code:'42P01'}:null}}
}}}}
export async function checkRateLimit(){s.limits++;return null}
export function formatAITextResponse(t){return t}
export async function runAI(feature,params){if(feature!=='simplify-text')throw Error('wrong feature');s.calls++;return {content:s.outputs.shift()??'I go home.'}}
`);
function compile(file: string, replacements: Record<string, string>): string {
  let code = ts.transpileModule(fs.readFileSync(path.resolve(file), "utf8"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  for (const [from, to] of Object.entries(replacements)) code = code.replaceAll(`"${from}"`, `"${to}"`);
  return dataModule(code);
}
const engineUrl = pathToFileURL(path.resolve("lib/simplify-engine.ts")).href;
const rulesUrl = pathToFileURL(path.resolve("lib/simplify-rules.ts")).href;
const service = compile("lib/simplify-service.ts", {
  "./ai/admin-client": mockModule, "./ai/run": mockModule, "./ai-output": mockModule,
  "./rate-limit": mockModule, "./simplify-engine": engineUrl,
});
const route = await import(compile("app/api/simplify-text/route.ts", {
  "next/server": nextModule, "@/lib/auth": authModule,
  "@/lib/simplify-rules": rulesUrl, "@/lib/simplify-service": service,
}));
const post = (body: unknown) => route.POST(new Request("http://local/api/simplify-text", { method: "POST", body: JSON.stringify(body) }));
assert.equal((await post({ text: "paragraph", level: "A1" })).status, 200);
assert.equal(state.calls, 1); assert.deepEqual(state.pages, [0, 1000, 2000]);
assert.equal((await (await post({ text: "paragraph", level: "A1" })).json()).cached, true);
assert.equal(state.calls, 1); assert.equal(state.limits, 1);
state.outputs = ["I roam home.", "I go home."];
const retry = await (await post({ text: "retry", level: "A1" })).json();
assert.equal(state.calls, 3); assert.equal(retry.coveragePct, 100);
assert.equal((await (await post({ text: "retry", level: "A1" })).json()).simplifiedText, "I go home.");
assert.equal(state.calls, 3); assert.equal(state.pages.length, 3); // kosakata dicache per instance
state.missing = true;
assert.equal((await post({ text: "without table", level: "A2" })).status, 200);
state.missing = false;
for (const input of [{ text: "x", level: "C2" }, { text: "x".repeat(2001), level: "A1" }, { text: "", level: "A1" }]) assert.equal((await post(input)).status, 400);
assert.equal((await route.POST(new Request("http://local", { method: "POST", body: "{" }))).status, 400);
const lookup = await import(compile("app/api/lookup/route.ts", {
  "../simplify-text/route": compile("app/api/simplify-text/route.ts", { "next/server": nextModule, "@/lib/auth": authModule, "@/lib/simplify-rules": rulesUrl, "@/lib/simplify-service": service }),
  "next/server": nextModule, "@/lib/ai/run": mockModule,
  // Simplify harus melewati auth, validasi, dan kuota lookup (dipegang rute simplify-text).
  "@/lib/auth": dataModule("export async function requireUser(){throw Error('simplify must bypass lookup auth')}"),
  "@/lib/rate-limit": dataModule("export async function checkRateLimit(){throw Error('simplify must bypass lookup quota')}"),
  "@/lib/ai/flags": dataModule("export async function isFeatureOn(){return true}"),
  "@/lib/ai/guard-rules": dataModule("export function validateBody(){throw Error('simplify must bypass lookup validation')}"),
  "@/lib/ai-output": dataModule("export function formatAITextResponse(t){return t};export function withAITextOutputRules(t){return t}"),
  "@/lib/user-level": dataModule("export function getUserCefr(){}"),
  "@/lib/lens-prompts": dataModule("export const LENS_PROMPTS={};export const LANGUAGE_EXEMPT_MODES=new Set();export const PROMPT_VERSION='t';export const RAW_OUTPUT_MODES=new Set()"),
  "@/lib/lenses": dataModule("export function resolveLensId(m){return m}"),
  "@/lib/lens-language": dataModule("export function lensLanguageKey(){};export function lensLanguageRule(){};export function normalizeLanguagePref(){}"),
  "@/lib/lens-cache": dataModule("export function lensCacheKey(){}"),
  "@/lib/lens-cache-server": dataModule("export async function getCachedLens(){};export async function putCachedLens(){}"),
  "@/lib/lens-safe": dataModule("export function splitBrief(t){return {brief:null,body:t}}"),
  "@/lib/datamuse-server": dataModule("export async function datamuseGet(){};export async function datamuseGetAll(){return []}"),
  "@/lib/datamuse": dataModule("export function lexiconPaths(){return []};export function mapIpa(){};export function mapSynonymCandidates(){return []};export function sanitizeLexiconWord(w){return w};export function isSingleWord(){return true}"),
}));
const analysis = await lookup.POST(new Request("http://local/api/lookup", { method: "POST", body: JSON.stringify({ word: "analysis paragraph", mode: "simplify", level: "B2" }) }));
const output = await analysis.json();
assert.equal(output.level, "B2"); assert.equal(output.result, output.simplifiedText);
assert.equal((await lookup.POST(new Request("http://local", { method: "POST", body: JSON.stringify({ word: "x", mode: "simplify", level: "C2" }) }))).status, 400);
Reflect.deleteProperty(globalThis, "__levelRouteTest");
console.log("LULUS route: miss/hit, retry, cache terbaik, 3 halaman NGSL, cache modul, migrasi belum ada, input 400, lookup shared engine.");
