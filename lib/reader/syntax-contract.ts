export const SYNTAX_CONTRACT_VERSION = "syntax-v4";
export const MAX_SYNTAX_INPUT = 6000;
export const MAX_SYNTAX_OUTPUT = 12000;
export const SYNTAX_DEADLINE_MS = 20000;
export const SYNTAX_ROLES = ["Subject", "Verb", "Object", "Complement", "Modifier", "Connector", "Other"] as const;
export type SyntaxRole = typeof SYNTAX_ROLES[number];
export interface AnalysisToken { text: string; role: SyntaxRole }
export function validSyntaxInput(text: unknown): text is string {
  return typeof text === "string" && text.trim().length > 0 && text.length <= MAX_SYNTAX_INPUT;
}
/** One object contract on server and client; never salvage markdown or invalid roles. */
export function parseSyntaxTokens(data: unknown): AnalysisToken[] | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const tokens = (data as { tokens?: unknown }).tokens;
  if (!Array.isArray(tokens) || tokens.length === 0 || tokens.length > MAX_SYNTAX_OUTPUT) return null;
  let size = 0;
  for (const token of tokens) {
    if (!token || typeof token !== "object" || Array.isArray(token) || typeof token.text !== "string" || token.text.length === 0 || !SYNTAX_ROLES.includes(token.role)) return null;
    size += token.text.length;
    if (size > MAX_SYNTAX_OUTPUT) return null;
  }
  return tokens;
}
