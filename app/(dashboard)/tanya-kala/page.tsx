import { redirect } from "next/navigation";
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string; konteks?: string }> }) {
  const p = await searchParams; const query = new URLSearchParams();
  if (p.tab) query.set("tab", p.tab);
  if (p.konteks) query.set("konteks", p.konteks);
  redirect(`/lingowise${query.size ? `?${query}` : ""}`);
}
