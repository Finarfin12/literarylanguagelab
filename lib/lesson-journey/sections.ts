import { parseLessonMarkup } from "../lesson-markup.ts";
import type { JourneyConfig, JourneyPresentation, JourneySection } from "./contracts";
export function sectionAnchor(title: string) { return title.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, ""); }
/** Preserve every original reading block; the page still owns its existing WhyBox. */
export function journeySections(body: string): JourneySection[] {
  const blocks = parseLessonMarkup(body).blocks;
  const md = blocks.map(b => b.type === "md" ? b.text : "```langkah\n" + b.steps.join("\n---\n") + "\n```").join("\n\n");
  const sections: JourneySection[] = []; let fence = false, lines: string[] = [], anchor = "pembuka-materi";
  const flush = () => { if (lines.join("\n").trim()) sections.push({ anchor, markdown: lines.join("\n").trim() }); lines = []; };
  for (const line of md.split("\n")) {
    if (/^\s*```/.test(line)) fence = !fence;
    const h = !fence && /^##\s+(.+)$/.exec(line);
    if (h) { flush(); anchor = sectionAnchor(h[1]); }
    lines.push(line);
  }
  flush(); return sections;
}
/** Invalid or incomplete configs always fall back to the original complete reading. */
export function validateJourney(raw: unknown, lessonSlug: string, body: string, activityIds: readonly string[]): JourneyPresentation | null {
  if (!raw || typeof raw !== "object") return null;
  const c = raw as JourneyConfig;
  if (c.schemaVersion !== 1 || c.lessonSlug !== lessonSlug || !/^(?:b0|pilot)-r\d+-\d{8}$/.test(c.revision) || !Array.isArray(c.steps) || c.steps.length > 40) return null;
  const sections = journeySections(body), anchors = sections.map(s => s.anchor), seen = new Set<string>(), read: string[] = [], activities: string[] = [];
  if (new Set(anchors).size !== anchors.length || c.steps[0]?.kind !== "intro") return null;
  for (const s of c.steps) {
    if (!s || typeof s.id !== "string" || seen.has(s.id) || !/^[a-z0-9-]{2,100}$/.test(s.id)) return null;
    seen.add(s.id);
    if (s.kind === "reading") read.push(s.anchor);
    else if (s.kind === "activity") { if (typeof s.title !== "string" || !s.title.trim()) return null; activities.push(s.activityId); }
    else if (s.kind !== "intro" || typeof s.text !== "string" || !s.text.trim() || typeof s.title !== "string") return null;
  }
  if (read.length !== anchors.length || read.some((a, i) => a !== anchors[i])) return null;
  if (activities.length !== 3 || new Set(activities).size !== 3 || activityIds.length !== 3 || activities.some(id => !activityIds.includes(id))) return null;
  if (c.steps.at(-1)?.kind !== "activity") return null;
  // Strip unknown nested properties rather than serializing a potentially private config.
  const steps = c.steps.map(s => s.kind === "reading" ? { id:s.id, kind:s.kind, anchor:s.anchor } : s.kind === "activity" ? { id:s.id, kind:s.kind, activityId:s.activityId, title:s.title } : { id:s.id, kind:s.kind, title:s.title, text:s.text });
  return { config: { schemaVersion:1, lessonSlug:c.lessonSlug, revision:c.revision, steps }, sections };
}
