import KalaPage from "@/components/kala-chat/KalaPage";
import { kalaDraft } from "@/lib/kala-entry";
import { loadKalaStarters } from "@/lib/kala-starters-server";
export const metadata = { title: "Tanya Kala · Literary Language Lab" };
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string; konteks?: string; tanya?: string; fokus?: string }> }) {
  const params = await searchParams;
  const examples = await loadKalaStarters();
  return <KalaPage {...examples} visitKey={crypto.randomUUID()} tab={params.tab} context={params.konteks} initialDraft={kalaDraft(params.tanya)} focusComposer={params.fokus === "1"} />;
}
