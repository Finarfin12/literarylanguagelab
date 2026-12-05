import { redirect } from "next/navigation";
import { legacyRedirectTarget } from "@/lib/kata-tabs";

// Flashcard SRS digabung ke Vocab Lab (format Kartu, spek 12 T8). Jadwal ulang tetap memakai algoritma SM-2 yang sama.
export default function FlashcardRedirect() {
  redirect(legacyRedirectTarget("/english-lab/flashcard") ?? "/kata/lab");
}
