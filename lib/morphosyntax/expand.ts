import { DETAIL_LIMITS, MORPHOSYNTAX_VERSION, type Language } from "./contracts.ts";
import { AnalysisValidationError, validateAnalysis, validateDetailInput } from "./validation.ts";

type Obj = Record<string, unknown>;
function fail(): never { throw new AnalysisValidationError(); }
function object(value: unknown): Obj {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail();
  return value as Obj;
}
function list(value: unknown, limit: number): unknown[] {
  if (!Array.isArray(value) || value.length > limit) fail();
  return value as unknown[];
}
function fields(value: Obj, allowed: string[]) {
  if (Object.keys(value).some(key => !allowed.includes(key))) fail();
}

/** Recover positions from exact surfaces, never from an AI's character counting.
 * The existing full validator remains the final authority, including Unicode,
 * coverage, identity, morphology and tree constraints. No linguistic repair.
 */
export function expandAnalysis(value: unknown, source: string, language: Language) {
  validateDetailInput(source, language);
  if (new TextEncoder().encode(JSON.stringify(value)).length > DETAIL_LIMITS.bytes) fail();
  const data = object(value);
  fields(data, ["status", "tokens", "constituents", "roots", "roles", "groups", "alternatives", "notes"]);
  let cursor = 0;
  const tokens = list(data.tokens, DETAIL_LIMITS.tokens).map((raw, index) => {
    const token = object(raw);
    fields(token, ["surface", "lemma", "partOfSpeech", "features", "morphology"]);
    if (typeof token.surface !== "string" || !token.surface.length) fail();
    while (cursor < source.length && /\s/u.test(source[cursor])) cursor++;
    const start = cursor;
    if (!source.startsWith(token.surface, cursor)) fail();
    cursor += token.surface.length;
    const morphology = object(token.morphology);
    fields(morphology, ["status", "parts", "note"]);
    let partCursor = start;
    const parts = list(morphology.parts, 16).map(rawPart => {
      if (!Array.isArray(rawPart) || rawPart.length !== 2 || typeof rawPart[0] !== "string" || !rawPart[0].length) fail();
      const partStart = partCursor;
      partCursor += rawPart[0].length;
      return { start: partStart, end: partCursor, surface: rawPart[0], kind: rawPart[1] };
    });
    return { ...token, id: `t${index + 1}`, start, end: cursor, morphology: { ...morphology, parts } };
  });
  function tree(input: Obj) {
    const constituents = list(input.constituents, DETAIL_LIMITS.nodes).map(raw => {
      const node = object(raw);
      fields(node, ["id", "category", "label", "children"]);
      if (typeof node.id !== "string") fail();
      const children = list(node.children, DETAIL_LIMITS.nodes);
      if (!children.length || children.some(child => typeof child !== "string")) fail();
      return { ...node, id: node.id, children: children as string[], start: 0, end: 0 };
    });
    const nodes = new Map(constituents.map(node => [node.id, node]));
    const bounds = new Map(tokens.map(token => [token.id, { start: token.start, end: token.end }]));
    const visiting = new Set<string>();
    function locate(id: string, depth: number): { start: number; end: number } {
      if (depth > DETAIL_LIMITS.depth || visiting.has(id)) fail();
      const found = bounds.get(id); if (found) return found;
      const node = nodes.get(id); if (!node) fail();
      visiting.add(id);
      const children = node.children.map(child => locate(child, depth + 1));
      visiting.delete(id);
      node.start = children[0].start; node.end = children.at(-1)!.end;
      bounds.set(id, { start: node.start, end: node.end });
      return node;
    }
    for (const node of constituents) locate(node.id, 1);
    return { constituents, roots: input.roots, roles: input.roles };
  }
  const alternatives = list(data.alternatives, 1).map(raw => {
    const item = object(raw); fields(item, ["label", "notes", "constituents", "roots", "roles"]);
    return { ...tree(item), label: item.label, notes: item.notes };
  });
  return validateAnalysis({ ...data, ...tree(data), alternatives, tokens, schemaVersion: MORPHOSYNTAX_VERSION, source, language, origin: "generated" }, source, language, "generated");
}
