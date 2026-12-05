import { redirect } from "next/navigation";
import { legacyRedirectTarget } from "@/lib/kata-tabs";

// Pencarian buku pindah ke Baca (/baca, spek 12). Pembaca buku /gutenberg/[id] tidak berubah.
export default function GutenbergRedirect() {
  redirect(legacyRedirectTarget("/gutenberg") ?? "/baca");
}
