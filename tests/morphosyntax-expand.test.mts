import assert from "node:assert/strict";
import { expandAnalysis } from "../lib/morphosyntax/expand.ts";
import { detailError } from "../lib/morphosyntax/errors.ts";
import { REVIEWED_EXAMPLES } from "../lib/morphosyntax/reviewed.ts";

for (const { analysis } of REVIEWED_EXAMPLES) {
  const compact = {
    status: analysis.status,
    tokens: analysis.tokens.map(({ surface, lemma, partOfSpeech, features, morphology }) => ({ surface, lemma, partOfSpeech, features, morphology: { ...morphology, parts: morphology.parts.map(p => [p.surface, p.kind]) } })),
    constituents: analysis.constituents.map(node => ({ id: node.id, category: node.category, label: node.label, children: node.children.map(id => { const i = analysis.tokens.findIndex(t => t.id === id); return i < 0 ? id : `t${i + 1}`; }) })),
    roots: analysis.roots,
    roles: analysis.roles.map(role => ({ ...role, targetId: analysis.tokens.some(t => t.id === role.targetId) ? `t${analysis.tokens.findIndex(t => t.id === role.targetId) + 1}` : role.targetId })),
    groups: analysis.groups.map(group => ({ ...group, tokenIds: group.tokenIds.map(id => `t${analysis.tokens.findIndex(t => t.id === id) + 1}`) })),
    alternatives: [], notes: analysis.notes,
  };
  const result = expandAnalysis(compact, analysis.source, analysis.language);
  assert.deepEqual(result.tokens.map(t => [t.start,t.end]), analysis.tokens.map(t => [t.start,t.end]));
  const changed = structuredClone(compact); changed.tokens[0].surface = "MISSING";
  assert.throws(() => expandAnalysis(changed, analysis.source, analysis.language));
}
function basic(source: string, surfaces: string[]) {
  return expandAnalysis({status:"complete",tokens:surfaces.map(surface=>({surface,lemma:null,partOfSpeech:"X",features:{},morphology:{status:"unanalysed",parts:[]}})),constituents:[{id:"s",category:"S",label:"Kalimat",children:surfaces.map((_,i)=>`t${i+1}`)}],roots:["s"],roles:[],groups:[],alternatives:[],notes:[]},source,"en");
}
assert.deepEqual(basic("🙂 book book!",["🙂","book","book","!"]).tokens.map(t=>[t.start,t.end]),[[0,2],[3,7],[8,12],[12,13]]);
assert.throws(()=>basic("e\u0301",["e","\u0301"]));
assert.throws(()=>basic("don't",["do","not"]));
assert.throws(()=>basic("book omitted",["book"]));
assert.equal(detailError(new Error("DETAIL_INCOMPLETE")).code,"too_long");
assert.equal(detailError({status:429}).code,"rate_limited");
assert.equal(detailError(new Error("INVALID")).code,"invalid_analysis");
console.log("PASS 18 golden offset roundtrips, emoji, repeated words, contractions, gaps and typed errors");
