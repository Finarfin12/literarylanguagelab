import Link from "next/link";
import BookCover from "@/components/baca/BookCover";
import { agoLabel, type ShelfBook } from "@/lib/reading-shelf";

/** Rak bacaan di atas pencarian buku (spek 12): buku dan teks yang sedang dibaca, dengan tautan lanjut. Tidak tampil bila rak kosong. */
export default function RakBacaan({ books }: { books: ShelfBook[] }) {
  if (books.length === 0) return null;
  return (
    <section aria-labelledby="rak-bacaan" className="mb-10">
      <h2 id="rak-bacaan" className="font-serif text-2xl font-medium text-foreground mb-3">Rak bacaan</h2>
      <ul className="flex gap-5 overflow-x-auto pb-2 -mx-4 px-4 md:mx-0 md:px-0 snap-x scroll-px-4 md:scroll-px-0">
        {books.map((b) => (
          <li key={b.id} className="snap-start shrink-0 w-[220px] md:w-[260px]">
            <Link href={b.href} className="flex gap-3 items-start min-h-[44px] rounded-card hover:bg-muted/60 transition-colors p-1 -m-1">
              <BookCover title={b.title} subtitle={b.author} coverUrl={b.coverUrl} size="sm" />
              <span className="min-w-0 pt-1">
                <span className="block font-serif text-lg font-medium leading-tight text-foreground line-clamp-3">{b.title}</span>
                <span className="block text-sm text-muted-foreground line-clamp-1">{b.author ?? ""}</span>
                <span className="block text-sm text-muted-foreground nums">{b.progress !== null ? `${Math.round(b.progress)}% dibaca` : agoLabel(b.lastActive)}</span>
                <span className="block font-semibold text-brand-ink mt-1">Lanjut baca</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
