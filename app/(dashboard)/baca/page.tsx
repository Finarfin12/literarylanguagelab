import { getRequestUser } from "@/utils/supabase/get-user";
import AnimatedPage from "@/components/AnimatedPage";
import BookSearch from "@/components/baca/BookSearch";
import RakBacaan from "@/components/baca/RakBacaan";
import { buildReadingShelf } from "@/lib/reading-shelf";
import { healShelfMeta } from "@/lib/reading-shelf-server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Baca · Literary Language Lab" };

const COLUMNS = "text_id, last_active_at, texts(title, author)";

/** Baca (spek 12): Rak bacaan di atas, lalu pencarian buku dari OpenLibrary, Gutendex, dan Internet Archive. Pembaca tidak berubah. */
export default async function BacaPage() {
  const { supabase, user } = await getRequestUser();
  let rows: unknown[] = [];
  if (user) {
    // Kolom sumber luar dan progres ada sejak migrasi 0005 dan seterusnya; bila belum ada, ambil kolom dasar saja.
    const full = await supabase
      .from("reading_sessions")
      .select(`${COLUMNS}, source_key, source_title, source_author, progress_pct`)
      .eq("user_id", user.id)
      .order("last_active_at", { ascending: false })
      .limit(40);
    rows = full.error ? ((await supabase.from("reading_sessions").select(COLUMNS).eq("user_id", user.id).order("last_active_at", { ascending: false }).limit(40)).data ?? []) : (full.data ?? []);
  }
  const books = await healShelfMeta(buildReadingShelf(rows as Parameters<typeof buildReadingShelf>[0]));
  return (
    <AnimatedPage>
      <BookSearch shelf={<RakBacaan books={books} />} />
    </AnimatedPage>
  );
}
