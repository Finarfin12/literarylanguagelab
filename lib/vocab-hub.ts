// Hub Kata (K10, S6): satu blok fokus (Review) lalu daftar ringkas pintu lain. Fungsi murni, tanpa akses database.

export interface VocabHubCard {
  key: "tersimpan" | "review" | "lab" | "inti" | "idiom" | "kamus";
  title: string;
  description: string;
  /** null = belum tersedia (tampil sebagai "Segera", bukan tautan). */
  href: string | null;
  /** Angka kecil di baris (mis. jumlah kata); tidak ada = tanpa angka. */
  count?: number;
  countLabel?: string;
  badge?: string;
}

/** Blok fokus di atas hub: aksi terpenting (mengulang kata yang jatuh tempo) atau penjelasan jujur bila tidak ada. */
export interface VocabHubFocus {
  due: number;
  /** Teks tombol utama; null bila tidak ada kata untuk diulang. */
  cta: string | null;
  href: string;
  headline: string;
  note: string;
  /** Tautan kedua bila tidak ada yang diulang (mis. ke kata tersimpan atau Kosakata Inti). */
  fallback: { label: string; href: string } | null;
}

export interface VocabHub {
  saved: number;
  due: number;
  /** Kalimat ringkas di bawah judul. */
  summary: string;
  focus: VocabHubFocus;
  /** Daftar ringkas pintu lain; Vocab Lab "Segera" selalu paling bawah. */
  cards: VocabHubCard[];
}

/** Vocab Lab dikerjakan di PR B (K29); sampai ada, barisnya tampil "Segera" tanpa tautan. */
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

  const focus: VocabHubFocus =
    due > 0
      ? {
          due,
          cta: `Ulang ${due} kata`,
          href: "/review",
          headline: String(due),
          note: "kata sudah waktunya diulang. Mengulang tepat waktu membuatnya awet.",
          fallback: null,
        }
      : {
          due: 0,
          cta: null,
          href: "/review",
          headline: "Belum ada kata untuk diulang",
          note: saved === 0 ? "Simpan kata dari bacaan, nanti jadwal ulangnya muncul di sini." : "Kata yang kamu simpan akan muncul di sini saat waktunya diulang.",
          fallback: saved === 0 ? { label: "Mulai dari Kosakata Inti", href: "/vocabulary/core" } : { label: "Lihat kata tersimpan", href: "/vocabulary" },
        };

  const cards: VocabHubCard[] = [
    { key: "tersimpan", title: "Tersimpan", description: "Semua kata yang kamu simpan dari bacaan.", href: "/vocabulary", count: saved, countLabel: "kata" },
    { key: "inti", title: "Kosakata Inti", description: "Kata paling sering dipakai, dari level A1.", href: "/vocabulary/core" },
    { key: "idiom", title: "Idiom", description: "Idiom Inggris beserta arti dan terjemahannya.", href: "/idioms" },
    { key: "kamus", title: "Kamus", description: "Cari arti dan contoh kata dengan cepat.", href: "/tools/a-z-dictionary" },
    {
      key: "lab",
      title: "Vocab Lab",
      description: "Latihan kata dengan kartu, pilihan ganda, pasangkan, dan ketik.",
      href: VOCAB_LAB_HREF,
      badge: VOCAB_LAB_HREF ? undefined : "Segera",
    },
  ];
  return { saved, due, summary, focus, cards };
}
