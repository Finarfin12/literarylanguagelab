"use client";

import { useState, useRef, useEffect } from "react";
import { BookOpen, Search, Loader2, Database, Archive, ExternalLink } from "lucide-react";
import Tabs from "@/components/ui/Tabs";
import Kala from "@/components/illustrations/Kala";
import { BookSpine, Button, ButtonLink, buttonClasses } from "@/components/ui/primitives";
import FocusCard from "@/components/learn/FocusCard";
import PageTitle from "@/components/PageTitle";
import { LENDING_EMPTY_MESSAGE, LENDING_ERROR_MESSAGE, LENDING_LOADING_MESSAGE, LENDING_NOTE, type LendingBook } from "@/lib/ia-lending";

// "internetarchive" = Internet Archive lewat /api/ia/search (v6 A6, menggantikan tab Gutenberg lewat server);
// OpenLibrary & Gutendex tetap memanggil sumbernya langsung dan perilakunya tidak berubah.
type SearchProvider = "openlibrary" | "gutendex" | "internetarchive";
// Di tab Internet Archive: "baca" = buku domain publik yang dibuka di pembaca; "pinjam" = buku modern yang dipinjam di archive.org (spek 08).
type IaMode = "baca" | "pinjam";

type BookResult = {
  id: string;
  title: string;
  author: string;
  subjects: string[];
  coverUrl?: string;
  provider: SearchProvider;
  /** Hanya untuk hasil Pinjam: tautan ke halaman buku di archive.org. Buku pinjaman tidak pernah dibuka di pembaca (P6). */
  borrowUrl?: string;
  year?: number | null;
};

type GutenbergBook = {
  id: number;
  title: string;
  authors: { name: string }[];
  subjects: string[];
  formats: Record<string, string>;
};

type IaSearchResponse = {
  items?: BookResult[];
  hasMore?: boolean;
};

type LendingResponse = {
  items?: LendingBook[];
  hasMore?: boolean;
};

function mapLending(b: LendingBook): BookResult {
  return { id: b.id, title: b.title, author: b.author, subjects: [], coverUrl: b.coverUrl ?? undefined, provider: "internetarchive", borrowUrl: b.borrowUrl, year: b.year };
}

type GutendexSearchResponse = {
  results?: GutenbergBook[];
};

type OpenLibraryDoc = {
  key: string;
  title: string;
  author_name?: string[];
  cover_i?: number;
  first_publish_year?: number;
  subject?: string[];
  id_project_gutenberg?: string[];
  has_fulltext?: boolean;
  language?: string[];
};

type OpenLibrarySearchResponse = {
  numFound: number;
  docs: OpenLibraryDoc[];
};

function mapGutendex(book: GutenbergBook): BookResult {
  return {
    id: String(book.id),
    title: book.title,
    author: book.authors.map((a) => a.name.split(",").reverse().join(" ")).join(", "),
    subjects: book.subjects,
    coverUrl: book.formats["image/jpeg"],
    provider: "gutendex",
  };
}

function mapOpenLibrary(doc: OpenLibraryDoc): BookResult {
  return {
    id: doc.id_project_gutenberg?.[0] || "",
    title: doc.title,
    author: doc.author_name?.join(", ") || "Unknown",
    subjects: doc.subject?.slice(0, 5) || [],
    coverUrl: doc.cover_i
      ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
      : undefined,
    provider: "openlibrary",
  };
}

/** Sampul buku; bila tidak ada atau gagal dimuat, punggung buku berjudul (BookSpine) menggantikannya (S2). */
function BookCover({ book }: { book: BookResult }) {
  const [failed, setFailed] = useState(false);
  if (!book.coverUrl || failed) return <BookSpine title={book.title} subtitle={book.author} className="w-20" />;
  // eslint-disable-next-line @next/next/no-img-element -- sampul dari sumber luar (Internet Archive, OpenLibrary, Gutendex)
  return <img src={book.coverUrl} alt="" loading="lazy" onError={() => setFailed(true)} className="w-20 h-28 object-cover rounded-md shrink-0 bg-muted" />;
}

/** Pencarian buku (halaman Baca). `shelf` = Rak bacaan dari server, ditaruh di bawah judul. */
export default function BookSearch({ shelf }: { shelf?: React.ReactNode }) {
  const [provider, setProvider] = useState<SearchProvider>("openlibrary");
  const [iaMode, setIaMode] = useState<IaMode>("baca");
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [books, setBooks] = useState<BookResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("gutenberg-provider");
    // Pilihan lama "server" (Gutenberg lewat server) dipetakan ke Internet Archive (IA1)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- preferensi sumber hanya terbaca dari localStorage setelah mount
    if (saved === "server" || saved === "internetarchive") setProvider("internetarchive");
    else if (saved === "openlibrary" || saved === "gutendex") setProvider(saved);
    if (localStorage.getItem("gutenberg-ia-mode") === "pinjam") setIaMode("pinjam");
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) localStorage.setItem("gutenberg-provider", provider);
  }, [provider, mounted]);

  useEffect(() => {
    if (mounted) localStorage.setItem("gutenberg-ia-mode", iaMode);
  }, [iaMode, mounted]);

  const borrow = provider === "internetarchive" && iaMode === "pinjam";

  // Hasil Baca di sini dan Pinjam berbeda jenis: ganti segmen mengosongkan hasil supaya tidak tercampur
  const changeIaMode = (m: IaMode) => {
    if (m === iaMode) return;
    abortRef.current?.abort();
    setIaMode(m);
    setBooks([]);
    setHasSearched(false);
    setHasMore(false);
    setError("");
    setPage(1);
  };

  const searchBooks = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setHasSearched(true);
    setError("");
    setBooks([]);
    setPage(1);

    try {
      if (provider === "openlibrary") {
        const res = await fetch(
          `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&has_fulltext=true&fields=key,title,author_name,cover_i,first_publish_year,subject,id_project_gutenberg,has_fulltext,language&limit=20&page=1`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("OpenLibrary gagal merespons. Coba lagi sebentar.");
        const data = (await res.json()) as OpenLibrarySearchResponse;
        const results = (data.docs || [])
          .filter((d) => d.id_project_gutenberg && d.id_project_gutenberg.length > 0 && d.has_fulltext)
          .map(mapOpenLibrary);
        setBooks(results);
        setHasMore(data.numFound > 20);
      } else if (provider === "gutendex") {
        const res = await fetch(
          `https://gutendex.com/books/?search=${encodeURIComponent(query)}&page=1`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Gutendex gagal merespons. Coba ganti ke OpenLibrary.");
        const data = (await res.json()) as GutendexSearchResponse;
        const results = (data.results || [])
          .filter((book) => Object.keys(book.formats).some((k) => k.startsWith("text/plain")))
          .map(mapGutendex);
        setBooks(results);
        setHasMore(!!data.results?.length && data.results.length >= 32);
      } else if (borrow) {
        // Pinjam: OpenLibrary borrowable lewat server (lib/ia-lending.ts). Hanya tautan ke archive.org, tanpa isi buku.
        const res = await fetch(`/api/ia/lending?q=${encodeURIComponent(query)}&page=1`, { signal: controller.signal });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(typeof body.error === "string" ? body.error : "OpenLibrary sedang bermasalah. Coba lagi sebentar lagi.");
        }
        const data = (await res.json()) as LendingResponse;
        setBooks((data.items || []).map(mapLending));
        setHasMore(!!data.hasMore);
      } else {
        // Internet Archive: server sudah menyaring hak cipta dan memetakan hasil (lib/internet-archive.ts)
        const res = await fetch(`/api/ia/search?q=${encodeURIComponent(query)}&page=1`, { signal: controller.signal });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(typeof body.error === "string" ? body.error : "Internet Archive sedang bermasalah. Coba OpenLibrary atau Gutendex.");
        }
        const data = (await res.json()) as IaSearchResponse;
        setBooks(data.items || []);
        setHasMore(!!data.hasMore);
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      console.error(err);
      // Pinjam: jaringan terputus (TypeError) diberi pesan P7 yang ramah, bukan "Failed to fetch"
      setError(err instanceof Error && !(borrow && err instanceof TypeError) ? err.message : borrow ? LENDING_ERROR_MESSAGE : "Gagal mencari buku.");
    } finally {
      setLoading(false);
    }
  };

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    const nextPage = page + 1;
    const controller = new AbortController();

    setLoadingMore(true);
    try {
      if (provider === "openlibrary") {
        const res = await fetch(
          `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&has_fulltext=true&fields=key,title,author_name,cover_i,first_publish_year,subject,id_project_gutenberg,has_fulltext,language&limit=20&page=${nextPage}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Gagal memuat lebih banyak.");
        const data = (await res.json()) as OpenLibrarySearchResponse;
        const results = (data.docs || [])
          .filter((d) => d.id_project_gutenberg && d.id_project_gutenberg.length > 0 && d.has_fulltext)
          .map(mapOpenLibrary);
        setBooks((prev) => [...prev, ...results]);
        setHasMore(data.numFound > nextPage * 20);
      } else if (provider === "gutendex") {
        const res = await fetch(
          `https://gutendex.com/books/?search=${encodeURIComponent(query)}&page=${nextPage}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Gagal memuat lebih banyak.");
        const data = (await res.json()) as GutendexSearchResponse;
        const results = (data.results || [])
          .filter((book) => Object.keys(book.formats).some((k) => k.startsWith("text/plain")))
          .map(mapGutendex);
        setBooks((prev) => [...prev, ...results]);
        setHasMore(!!data.results?.length && data.results.length >= 32);
      } else if (borrow) {
        const res = await fetch(`/api/ia/lending?q=${encodeURIComponent(query)}&page=${nextPage}`, { signal: controller.signal });
        if (!res.ok) throw new Error("Gagal memuat lebih banyak.");
        const data = (await res.json()) as LendingResponse;
        setBooks((prev) => [...prev, ...(data.items || []).map(mapLending)]);
        setHasMore(!!data.hasMore);
      } else {
        const res = await fetch(`/api/ia/search?q=${encodeURIComponent(query)}&page=${nextPage}`, { signal: controller.signal });
        if (!res.ok) throw new Error("Gagal memuat lebih banyak.");
        const data = (await res.json()) as IaSearchResponse;
        setBooks((prev) => [...prev, ...(data.items || [])]);
        setHasMore(!!data.hasMore);
      }
      setPage(nextPage);
    } catch {
      // silently fail for load more
    } finally {
      setLoadingMore(false);
    }
  };

  const getBookUrl = (book: BookResult) => {
    const params = new URLSearchParams();
    params.set("title", book.title);
    params.set("author", book.author);
    return `/gutenberg/${encodeURIComponent(book.id)}?${params.toString()}`;
  };

  if (!mounted) return null;

  const SOURCE_NOTE: Record<SearchProvider, string> = {
    openlibrary: "Jutaan buku, dengan sampul.",
    gutendex: "Koleksi Project Gutenberg, ringan.",
    internetarchive: "Buku domain publik. Sebagian hasil pindaian, mungkin ada salah ketik.",
  };
  const SOURCE_LABEL: Record<SearchProvider, string> = { openlibrary: "OpenLibrary", gutendex: "Gutendex", internetarchive: "Internet Archive" };

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto min-h-full flex flex-col pb-24 lg:pb-8">
      <PageTitle title="Baca" kala={<Kala pose="membaca" size={72} />}>Cari buku sastra klasik domain publik, lalu baca utuh dan gratis.</PageTitle>

      {shelf}

      <Tabs<SearchProvider>
        label="Sumber buku"
        value={provider}
        onChange={setProvider}
        items={[
          { value: "openlibrary", label: SOURCE_LABEL.openlibrary, icon: <BookOpen className="w-4 h-4" aria-hidden="true" /> },
          { value: "gutendex", label: SOURCE_LABEL.gutendex, icon: <Database className="w-4 h-4" aria-hidden="true" /> },
          { value: "internetarchive", label: SOURCE_LABEL.internetarchive, icon: <Archive className="w-4 h-4" aria-hidden="true" /> },
        ]}
      />
      <p className="text-sm text-muted-foreground mt-3 mb-5">{borrow ? LENDING_NOTE : SOURCE_NOTE[provider]}</p>

      <FocusCard className="mb-10 max-w-3xl w-full !p-3 md:!p-4">
      <form onSubmit={searchBooks} className="flex gap-2" role="search">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={`Cari buku lewat ${SOURCE_LABEL[provider]}`}
            placeholder="Judul buku atau nama penulis"
            className="w-full min-h-[48px] bg-card border border-[#d8d0be] dark:border-border rounded-control py-3 pl-11 pr-4 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-solid focus:ring-2 focus:ring-brand-solid/25"
          />
        </div>
        <Button type="submit" loading={loading} className="min-h-[48px] px-6">Cari</Button>
      </form>
      </FocusCard>

      {provider === "internetarchive" && (
        <div className="mb-8 -mt-4 max-w-3xl">
          <Tabs<IaMode>
            label="Cara memakai Internet Archive"
            value={iaMode}
            onChange={changeIaMode}
            items={[
              { value: "baca", label: "Baca di sini" },
              { value: "pinjam", label: "Pinjam" },
            ]}
          />
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center gap-3 py-20" role="status" aria-label={borrow ? LENDING_LOADING_MESSAGE : "Mencari buku"}>
          <Loader2 className="w-10 h-10 text-muted-foreground animate-spin" aria-hidden="true" />
          {borrow && <p className="text-muted-foreground">{LENDING_LOADING_MESSAGE}</p>}
        </div>
      )}

      {!loading && error && (
        <div className="py-12 max-w-2xl">
          <div className="flex items-start gap-4">
            <Kala pose="bingung" size={72} />
            <div>
              <p className="text-lg font-serif text-foreground">{error}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {(["openlibrary", "gutendex", "internetarchive"] as SearchProvider[])
                  .filter((p) => p !== provider)
                  .map((p) => (
                    <Button key={p} variant="secondary" onClick={() => { setProvider(p); setError(""); }}>
                      Coba lewat {SOURCE_LABEL[p]}
                    </Button>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {!loading && !error && hasSearched && books.length === 0 && (
        <div className="py-12 max-w-2xl flex items-start gap-4">
          <Kala pose="berpikir" size={72} />
          <p className="text-lg font-serif text-foreground">{borrow ? LENDING_EMPTY_MESSAGE : "Tidak ada buku yang cocok dengan pencarianmu. Coba judul lain atau sumber lain."}</p>
        </div>
      )}

      {!loading && !error && books.length > 0 && (
        <>
          <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {books.map((book) => (
              <li key={book.id} className="bg-card border border-border rounded-card p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start gap-4">
                  <BookCover book={book} />
                  <div className="min-w-0 flex-1">
                    <h2 className="font-serif font-medium text-lg leading-tight mb-1 line-clamp-3">{book.title}</h2>
                    <p className="text-sm text-muted-foreground line-clamp-2">{book.author}{book.year ? ` · ${book.year}` : ""}</p>
                    {book.subjects.length > 0 && (
                      <p className="mt-2 text-xs text-muted-foreground line-clamp-1">{book.subjects.slice(0, 2).map((s) => s.split("--")[0].trim()).join(", ")}</p>
                    )}
                  </div>
                </div>
                {book.borrowUrl ? (
                  <a
                    href={book.borrowUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClasses("secondary", "w-full")}
                  >
                    Pinjam di Internet Archive
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    <span className="sr-only"> (buka di tab baru)</span>
                  </a>
                ) : (
                  <ButtonLink href={getBookUrl(book)} variant="secondary" className="w-full">Baca</ButtonLink>
                )}
              </li>
            ))}
          </ul>

          {hasMore && (
            <div className="flex justify-center mt-8">
              <Button variant="secondary" onClick={loadMore} loading={loadingMore}>
                {loadingMore ? "Memuat" : "Muat lagi"}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
