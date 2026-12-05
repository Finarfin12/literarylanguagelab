// Kartu hub Kata (K10): satu pintu untuk semua urusan kosakata. Fungsi murni, tanpa akses database.

export interface VocabHubCard {
  key: "tersimpan" | "review" | "lab" | "inti" | "idiom" | "kamus";
  title: string;
  description: string;
  /** null = belum tersedia (tampil sebagai "Segera", bukan tautan). */
  href: string | null;
  /** Angka kecil di kartu (mis. jumlah kata); tidak ada = tanpa angka. */
  count?: number;
  countLabel?: string;
  badge?: string;
}

export interface VocabHub {
  saved: number;
  due: number;
  /** Kalimat ringkas di atas kartu. */
  summary: string;
  cards: VocabHubCard[];
}

/** Vocab Lab dikerjakan di PR B (K29); sampai ada, kartunya tampil "Segera" tanpa tautan. */
export const VOCAB_LAB_HREF: string | null = null;

export function buildVocabHub(input: { saved: number; due: number }): VocabHub {
  const saved = Math.max(0, Math.floor(input.saved || 0));
  const due = Math.max(0, Math.floor(input.due || 0));
  const summary =
    saved === 0
      ? "Belum ada kata tersimpan. Simpan kata dari bacaan, atau mulai dari Kosakata Inti."
      : due > 0
        ? `${saved} kata tersimpan, ${due} sudah waktunya diulang.`
        : `${saved} kata tersimpan, tidak ada yang menunggu review.`;

  const review: VocabHubCard = {
    key: "review",
    title: "Review",
    description: due > 0 ? "Ulangi kata yang sudah waktunya agar tidak lupa." : "Tidak ada kata yang menunggu. Kembali lagi nanti.",
    href: "/review",
    count: due,
    countLabel: "jatuh tempo",
  };
  const tersimpan: VocabHubCard = {
    key: "tersimpan",
    title: "Tersimpan",
    description: "Semua kata yang kamu simpan dari bacaan.",
    href: "/vocabulary",
    count: saved,
    countLabel: "kata",
  };
  const lab: VocabHubCard = {
    key: "lab",
    title: "Vocab Lab",
    description: "Latihan kata dengan kartu, pilihan ganda, pasangkan, dan ketik.",
    href: VOCAB_LAB_HREF,
    badge: VOCAB_LAB_HREF ? undefined : "Segera",
  };
  const inti: VocabHubCard = { key: "inti", title: "Kosakata Inti", description: "Kata paling sering dipakai, dari level A1.", href: "/vocabulary/core" };
  const idiom: VocabHubCard = { key: "idiom", title: "Idiom", description: "Idiom Inggris beserta arti dan terjemahannya.", href: "/idioms" };
  const kamus: VocabHubCard = { key: "kamus", title: "Kamus", description: "Cari arti dan contoh kata dengan cepat.", href: "/tools/a-z-dictionary" };

  // Review didahulukan bila ada yang jatuh tempo; selain itu Tersimpan.
  const cards = due > 0 ? [review, tersimpan, lab, inti, idiom, kamus] : [tersimpan, review, lab, inti, idiom, kamus];
  return { saved, due, summary, cards };
}
