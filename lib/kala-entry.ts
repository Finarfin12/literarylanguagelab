/** Query strings are drafts, never instructions to send a message. */
export function kalaDraft(value: unknown): string {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f-\u009f]/g, "").slice(0, 300) : "";
}

export function kalaWordHref(value: unknown): string {
  const word = typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f-\u009f<>]/g, "").trim().slice(0, 60) : "";
  if (!word) return "/lingowise";
  return "/lingowise?" + new URLSearchParams({ konteks: "kata:" + word, fokus: "1" });
}

export function kalaStarterHref(starter: string): string {
  return "/lingowise?" + new URLSearchParams({ tanya: kalaDraft(starter), fokus: "1" });
}
