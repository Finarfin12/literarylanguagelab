import KalaPage from "@/components/kala-chat/KalaPage";
export const metadata = { title: "Tanya Kala · Literary Language Lab" };
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string; konteks?: string }> }) {
  const params = await searchParams;
  return <KalaPage tab={params.tab} context={params.konteks} />;
}
