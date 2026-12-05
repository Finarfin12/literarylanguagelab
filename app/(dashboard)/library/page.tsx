import { redirect } from "next/navigation";
import { legacyRedirectTarget } from "@/lib/kata-tabs";

// Library teks pindah ke tab Teks di Kata (spek 12, T7). Rute lama tetap hidup dan meneruskan ?q= dan ?level=.
export default async function LibraryRedirect({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  redirect(legacyRedirectTarget("/library", await searchParams) ?? "/kata/teks");
}
