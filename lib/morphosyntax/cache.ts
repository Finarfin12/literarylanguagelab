import type { MorphosyntaxAnalysis } from "./contracts.ts";

/** Keys must contain actor identity and schema; no book text is persisted. */
export class AnalysisCache {
  private entries = new Map<string, { expires: number; value: MorphosyntaxAnalysis }>();
  private now: () => number;
  private capacity: number;
  private ttl: number;
  constructor(now = Date.now, capacity = 16, ttl = 15 * 60 * 1000) { this.now = now; this.capacity = capacity; this.ttl = ttl; }
  get(key: string): MorphosyntaxAnalysis | undefined {
    const entry = this.entries.get(key);
    if (!entry) return;
    this.entries.delete(key);
    if (entry.expires <= this.now()) return;
    this.entries.set(key, entry);
    return structuredClone(entry.value);
  }
  set(key: string, value: MorphosyntaxAnalysis) {
    for (const [name, entry] of this.entries) if (entry.expires <= this.now()) this.entries.delete(name);
    this.entries.delete(key);
    this.entries.set(key, { expires: this.now() + this.ttl, value: structuredClone(value) });
    while (this.entries.size > this.capacity) this.entries.delete(this.entries.keys().next().value!);
  }
  clear() { this.entries.clear(); }
}
