export const MORPHOSYNTAX_VERSION = "morphosyntax-v1" as const;
export const DETAIL_LIMITS = { input: 2000, tokens: 256, nodes: 512, depth: 24, bytes: 65536, deadline: 20000, maxTokens: 4096 } as const;
export type Language = "en" | "id";
export interface Span { start: number; end: number }
export interface SelectedWord extends Span { surface: string }
export interface MorphToken extends SelectedWord {
  id: string;
  lemma: string | null;
  partOfSpeech: string;
  features: Record<string, string>;
  morphology: {
    status: "regular" | "irregular" | "zero" | "unknown" | "unanalysed";
    parts: (SelectedWord & { kind: "root" | "derivation" | "inflection" | "voice" | "clitic" })[];
    note?: string;
  };
}
export interface Constituent extends Span { id: string; category: "S" | "CLAUSE" | "NP" | "VP" | "PP" | "ADJP" | "ADVP" | "COORD" | "FRAGMENT" | "X"; label: string; children: string[] }
export interface FunctionalRole { id: string; kind: "subject" | "predicate" | "object" | "complement" | "modifier" | "agent" | "connector" | "unknown"; targetId: string; clauseId: string; explanation?: string }
export interface AnalysisTree { constituents: Constituent[]; roots: string[]; roles: FunctionalRole[] }
export interface MorphosyntaxAnalysis extends AnalysisTree {
  schemaVersion: typeof MORPHOSYNTAX_VERSION;
  source: string;
  language: Language;
  origin: "reviewed" | "generated";
  status: "complete" | "partial";
  tokens: MorphToken[];
  groups: { id: string; kind: "phrasal-verb" | "contraction" | "compound"; tokenIds: string[]; lemma: string; note?: string }[];
  alternatives: (AnalysisTree & { label: string; notes: string[] })[];
  notes: string[];
}
