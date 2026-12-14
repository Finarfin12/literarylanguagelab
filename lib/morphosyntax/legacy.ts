/** Preserve the old two-level response and its two translation strategies. */
export function validLegacyAnalysis(value: unknown, source: string): boolean {
  if (!value || typeof value !== "object" || new TextEncoder().encode(JSON.stringify(value)).length > 65536) return false;
  const data = value as Record<string, unknown>;
  const plain = (value: unknown, max = 10000): value is string => typeof value === "string" && value.length <= max && !/[<>\u0000]/u.test(value);
  if (data.sentence !== source || !Array.isArray(data.tree) || !data.tree.length || data.tree.length > 64 || !plain(data.anatomy_explanation)) return false;
  for (const node of data.tree) {
    if (!node || !plain(node.type, 100) || !plain(node.text) || !Array.isArray(node.children) || node.children.length > 256) return false;
    if (!node.children.every((child: { type?: unknown; text?: unknown } | null) => child && plain(child.type, 100) && plain(child.text))) return false;
  }
  return Array.isArray(data.translation_strategies) && data.translation_strategies.length === 2 &&
    data.translation_strategies.every((item, index) => item && item.name === ["Keep Structure", "Split Sentences"][index] && plain(item.indonesian) && plain(item.explanation));
}
