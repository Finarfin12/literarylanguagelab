import { redirect } from "next/navigation";
import { legacyRedirectTarget } from "@/lib/kata-tabs";

// Grammar pindah ke tab Grammar di Kata (spek 12, T7). Halaman topik /english-lab/grammar/[slug] tidak berubah.
export default function GrammarRedirect() {
  redirect(legacyRedirectTarget("/english-lab/grammar") ?? "/kata/grammar");
}
