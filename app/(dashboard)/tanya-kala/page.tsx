import { redirect } from "next/navigation";
import { kalaDraft } from "@/lib/kala-entry";
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string; konteks?: string; tanya?: string; fokus?: string }> }) {
  const p = await searchParams; const query = new URLSearchParams();
  if (p.tab) query.set("tab", p.tab);
  if (p.konteks) query.set("konteks", p.konteks);
  if (kalaDraft(p.tanya)) query.set("tanya", kalaDraft(p.tanya));
  if (p.fokus === "1") query.set("fokus", "1");
  redirect(`/lingowise${query.size ? `?${query}` : ""}`);
}
