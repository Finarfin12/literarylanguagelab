// Label bukti kemampuan dalam bahasa Indonesia dan langkah berikutnya per keterampilan (spek 15, R2-R3). Murni, tanpa database.
// Tidak ada slug mentah ("exercise-session") yang boleh sampai ke layar.

export type EvidenceSkill = "reading" | "vocabulary" | "grammar" | "listening" | "production";

/** Sumber bukti yang dicatat kode saat ini (lihat recordEvidence) dan label tampilannya. */
export const EVIDENCE_SOURCE_LABELS: Record<string, string> = {
  reader_quiz: "Kuis bacaan",
  grammar_clinic: "Grammar Clinic",
  writing_eval: "Latihan menulis",
  dialogue: "Dialogue Simulator",
  listening_test: "Listening Test",
  listening_challenge: "Latihan menyimak",
  level_test: "Tes Naik Level",
  "exercise-session": "Latihan",
};

const EXERCISE_BY_SKILL: Record<EvidenceSkill, string> = {
  reading: "Latihan membaca",
  vocabulary: "Latihan kosakata",
  grammar: "Latihan grammar",
  listening: "Latihan menyimak",
  production: "Latihan menulis",
};

/** Sumber yang dikenal tetapi tanpa label khusus jatuh ke kalimat netral, bukan slug. */
export function evidenceLabel(source: string | null | undefined, skill?: string | null): string | null {
  if (!source) return null;
  if (source === "exercise-session") return EXERCISE_BY_SKILL[(skill as EvidenceSkill) ?? "grammar"] ?? EVIDENCE_SOURCE_LABELS[source];
  return EVIDENCE_SOURCE_LABELS[source] ?? "Aktivitas belajar";
}

export interface NextStepLink {
  label: string;
  href: string;
}

/** Satu tautan langkah berikutnya per keterampilan. `target` = level berikutnya (mis. "B1"); null di level tertinggi. */
export function skillNextStep(skill: EvidenceSkill, target: string | null): NextStepLink {
  switch (skill) {
    case "reading":
      return { label: target ? `Baca teks ${target} di Kata › Teks` : "Baca teks di Kata › Teks", href: target ? `/kata/teks?level=${target}` : "/kata/teks" };
    case "vocabulary":
      return { label: "Latih kata di Vocab Lab", href: "/kata/lab" };
    case "grammar":
      return { label: "Buka Grammar Clinic", href: "/english-lab/grammar-clinic" };
    case "listening":
      return { label: "Coba Listening Test", href: "/english-lab/listening-test" };
    case "production":
      return { label: "Coba Dialogue Simulator", href: "/english-lab/dialogue-simulator" };
  }
}

/** Teks "Mengacu CEFR" di bawah level besar. */
export const CEFR_NOTE = "Mengacu CEFR, bukan sertifikasi.";

/** Waktu relatif Indonesia: "baru saja", "5 menit lalu", "3 jam lalu", "2 hari lalu". */
export function agoId(iso: string | null | undefined, now: number = Date.now()): string {
  if (!iso) return "";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  const min = Math.round((now - t) / 60000);
  if (min < 1) return "baru saja";
  if (min < 60) return `${min} menit lalu`;
  const hour = Math.round(min / 60);
  if (hour < 24) return `${hour} jam lalu`;
  return `${Math.round(hour / 24)} hari lalu`;
}

/**
 * Aktivitas (activity_logs.action_type) dalam bahasa Indonesia. Kolom ini teks bebas berbahasa Inggris yang ditulis tiap rute
 * ("Saved word: hesitation", "Tool Used: Sentence Architect", "reviewed_vocab", ...). Pola yang dikenal diterjemahkan;
 * yang tidak dikenal menjadi "Aktivitas belajar", tidak pernah menampilkan teks mentah.
 */
export function activityText(actionType: string | null | undefined): string {
  const a = (actionType ?? "").trim();
  let m: RegExpMatchArray | null;
  if (a === "reviewed_vocab") return "Mengulang kata";
  if ((m = a.match(/^Saved word:\s*(.+)$/i))) return `Menyimpan kata ${m[1].trim()}`;
  if ((m = a.match(/^Saved collocations for:\s*(.+)$/i))) return `Menyimpan kolokasi kata ${m[1].trim()}`;
  if ((m = a.match(/^Word Lookup:\s*(.+)$/i))) return "Mencari arti kata";
  if ((m = a.match(/^Tool Used:\s*(.+?)(?:\s*\(.*\))?$/i))) return `Memakai alat ${m[1].trim()}`;
  if ((m = a.match(/^Completed Writing Challenge for\s*(.+)$/i))) return `Menyelesaikan Writing Challenge: ${m[1].trim()}`;
  return "Aktivitas belajar";
}
