import { DETAIL_LIMITS, MORPHOSYNTAX_VERSION, type MorphosyntaxAnalysis, type Language, type SelectedWord } from "./contracts.ts";
import { graphemeBoundaries, validSpan } from "./offsets.ts";

export class AnalysisValidationError extends Error { constructor() { super("Analisis tidak memenuhi kontrak struktur."); } }
function fail(): never { throw new AnalysisValidationError(); }
type Obj = Record<string, unknown>;
function object(value: unknown): Obj { if (!value || typeof value !== "object" || Array.isArray(value)) fail(); return value as Obj; }
function keys(value: Obj, allowed: string[], required = allowed) { if (Object.keys(value).some(key => !allowed.includes(key)) || required.some(key => !(key in value))) fail(); }
function list(value: unknown, limit: number): unknown[] { if (!Array.isArray(value) || value.length > limit) fail(); return value as unknown[]; }
function string(value: unknown, max = 500): string { if (typeof value !== "string" || value.length > max || /[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(value)) fail(); return value as string; }
function choice(value: unknown, options: readonly string[]): string { const result = string(value, 50); if (!options.includes(result)) fail(); return result; }
const id = (value: unknown) => { const result = string(value, 64); if (!/^[A-Za-z][A-Za-z0-9_-]*$/u.test(result)) fail(); return result; };
const pos = ["ADJ", "ADP", "ADV", "AUX", "CCONJ", "DET", "INTJ", "NOUN", "NUM", "PART", "PRON", "PROPN", "PUNCT", "SCONJ", "SYM", "VERB", "X"];
const categories = ["S", "CLAUSE", "NP", "VP", "PP", "ADJP", "ADVP", "COORD", "FRAGMENT", "X"];
const roles = ["subject", "predicate", "object", "complement", "modifier", "agent", "connector", "unknown"];
const wholeFormIrregulars = new Map([["children", "child"], ["went", "go"]]);

export function validateDetailInput(text: unknown, language: unknown, selected?: unknown): { text: string; language: Language; selected?: SelectedWord } {
  if (typeof text !== "string" || !text.trim() || text.length > DETAIL_LIMITS.input || !text.isWellFormed() || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(text)) fail();
  if (language !== "en" && language !== "id") fail();
  let result: SelectedWord | undefined;
  if (selected !== undefined) {
    const item = object(selected); keys(item, ["start", "end", "surface"]);
    result = item as unknown as SelectedWord;
    if (!validSpan(text, result) || typeof item.surface !== "string" || text.slice(result.start, result.end) !== item.surface) fail();
  }
  return { text, language, selected: result };
}

/** Validates syntax and offsets; a valid schema is not a linguistic guarantee. */
export function validateAnalysis(value: unknown, source: string, language: Language, expectedOrigin: "reviewed" | "generated"): MorphosyntaxAnalysis {
  validateDetailInput(source, language);
  if (new TextEncoder().encode(JSON.stringify(value)).length > DETAIL_LIMITS.bytes) fail();
  const data = object(value);
  keys(data, ["schemaVersion", "source", "language", "origin", "status", "tokens", "constituents", "roots", "roles", "groups", "alternatives", "notes"]);
  if (data.schemaVersion !== MORPHOSYNTAX_VERSION || data.source !== source || data.language !== language || data.origin !== expectedOrigin) fail();
  choice(data.status, ["complete", "partial"]);
  const boundaries = graphemeBoundaries(source);
  const identities = new Set<string>();
  const takeId = (value: unknown) => { const name = id(value); if (identities.has(name)) fail(); identities.add(name); return name; };
  const span = (item: Obj) => { if (!validSpan(source, item as unknown as SelectedWord, boundaries)) fail(); return { start: item.start as number, end: item.end as number }; };
  const tokens = new Map<string, { start: number; end: number }>();
  let cursor = 0;
  for (const entry of list(data.tokens, DETAIL_LIMITS.tokens)) {
    const token = object(entry); keys(token, ["id", "start", "end", "surface", "lemma", "partOfSpeech", "features", "morphology"]);
    const name = takeId(token.id); const bounds = span(token);
    if (bounds.start < cursor || source.slice(cursor, bounds.start).trim() || token.surface !== source.slice(bounds.start, bounds.end)) fail();
    cursor = bounds.end; tokens.set(name, bounds);
    if (token.lemma !== null) string(token.lemma, 200);
    choice(token.partOfSpeech, pos);
    const features = object(token.features);
    for (const [key, value] of Object.entries(features)) { choice(key, ["Number", "Person", "Tense", "VerbForm", "Voice", "Mood", "Case", "Degree", "Polarity", "PronType", "Definite", "Aspect"]); string(value, 80); }
    const morphology = object(token.morphology); keys(morphology, ["status", "parts", "note"], ["status", "parts"]);
    const status = choice(morphology.status, ["regular", "irregular", "zero", "unknown", "unanalysed"]);
    // These reviewed whole-form cases must never become invented regular
    // segments merely because an upstream model labels them "regular".
    const wholeFormLemma = language === "en" ? wholeFormIrregulars.get((token.surface as string).toLowerCase()) : undefined;
    if (wholeFormLemma && (status === "regular" || status === "zero" || (status === "irregular" && token.lemma !== null && (token.lemma as string).toLowerCase() !== wholeFormLemma))) fail();
    if (morphology.note !== undefined) string(morphology.note);
    let partCursor = bounds.start;
    const parts = list(morphology.parts, 16);
    if (status !== "regular" && parts.length) fail();
    for (const entry of parts) {
      const part = object(entry); keys(part, ["start", "end", "surface", "kind"]); const location = span(part);
      if (location.start !== partCursor || location.end > bounds.end || part.surface !== source.slice(location.start, location.end)) fail();
      choice(part.kind, ["root", "derivation", "inflection", "voice", "clitic"]); partCursor = location.end;
    }
    if (status === "regular" && (!parts.length || partCursor !== bounds.end)) fail();
  }
  if (!tokens.size || source.slice(cursor).trim()) fail();
  let nodeCount = tokens.size;
  function tree(input: Obj) {
    const nodes = new Map<string, { start: number; end: number; children: string[] }>();
    for (const entry of list(input.constituents, DETAIL_LIMITS.nodes)) {
      const node = object(entry); keys(node, ["id", "category", "label", "start", "end", "children"]);
      const name = takeId(node.id); const bounds = span(node);
      choice(node.category, categories); string(node.label, 120);
      const children = list(node.children, DETAIL_LIMITS.nodes).map(id); if (!children.length) fail();
      nodes.set(name, { ...bounds, children }); nodeCount++;
    }
    const visited = new Set<string>();
    const walked: string[] = [];
    function visit(name: string, depth: number): { start: number; end: number } {
      if (depth > DETAIL_LIMITS.depth || visited.has(name)) fail(); visited.add(name);
      const token = tokens.get(name); if (token) { walked.push(name); return token; }
      const node = nodes.get(name); if (!node) fail();
      let end = node.start;
      for (const child of node.children) {
        const bounds = visit(child, depth + 1);
        if (bounds.start < end || bounds.end > node.end || source.slice(end, bounds.start).trim()) fail();
        end = bounds.end;
      }
      if (source.slice(end, node.end).trim()) fail();
      return node;
    }
    let end = 0;
    for (const root of list(input.roots, DETAIL_LIMITS.nodes).map(id)) {
      if (!nodes.has(root)) fail(); const bounds = visit(root, 1);
      if (bounds.start < end || source.slice(end, bounds.start).trim()) fail(); end = bounds.end;
    }
    if (source.slice(end).trim() || visited.size !== nodes.size + tokens.size || walked.join("|") !== [...tokens.keys()].join("|")) fail();
    for (const entry of list(input.roles, DETAIL_LIMITS.nodes)) {
      const role = object(entry); keys(role, ["id", "kind", "targetId", "clauseId", "explanation"], ["id", "kind", "targetId", "clauseId"]);
      takeId(role.id); choice(role.kind, roles);
      const target = nodes.get(id(role.targetId)) ?? tokens.get(id(role.targetId)); const clause = nodes.get(id(role.clauseId));
      if (!target || !clause || target.start < clause.start || target.end > clause.end) fail();
      const clauseEntry = (input.constituents as Obj[]).find(item => item.id === role.clauseId);
      if (!clauseEntry || !["S", "CLAUSE", "FRAGMENT"].includes(String(clauseEntry.category))) fail();
      if (role.explanation !== undefined) string(role.explanation);
    }
  }
  tree(data);
  for (const entry of list(data.alternatives, 3)) {
    const alternative = object(entry); keys(alternative, ["label", "notes", "constituents", "roots", "roles"]);
    string(alternative.label, 150); for (const note of list(alternative.notes, 16)) string(note); tree(alternative);
  }
  if (nodeCount > DETAIL_LIMITS.nodes) fail();
  for (const entry of list(data.groups, 64)) {
    const group = object(entry); keys(group, ["id", "kind", "tokenIds", "lemma", "note"], ["id", "kind", "tokenIds", "lemma"]);
    takeId(group.id); choice(group.kind, ["phrasal-verb", "contraction", "compound"]); string(group.lemma, 100);
    const members = list(group.tokenIds, 16).map(id);
    if (!members.length || new Set(members).size !== members.length || members.some(name => !tokens.has(name))) fail();
    if (group.note !== undefined) string(group.note);
  }
  for (const note of list(data.notes, 16)) string(note);
  return value as MorphosyntaxAnalysis;
}
