"use client";

import Swal from "sweetalert2";
import { useEffect, useMemo, useState } from "react";
import { BookmarkPlus, Check, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import PageTitle from "@/components/PageTitle";
import Kala from "@/components/illustrations/Kala";
import { Button } from "@/components/ui/primitives";
import { filterCurated, levelLabel, levelsPresent, registerLabel, sourceLinks, splitIdioms, type IdiomRow } from "@/lib/idioms-view";

const PAGE_SIZE = 30;

/** Idiom (spek 14): "Daftar idiom" kurasi (dibaca semua pengguna) dan "Idiom milikku" (tambah dan hapus sendiri). */
export default function IdiomLibraryPage() {
  const supabase = createClient();
  const [rows, setRows] = useState<IdiomRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [level, setLevel] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE_SIZE);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [savingId, setSavingId] = useState<string | null>(null);

  const [newIdiom, setNewIdiom] = useState("");
  const [newMeaning, setNewMeaning] = useState("");
  const [newOrigin, setNewOrigin] = useState("");
  const [newExample, setNewExample] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchIdioms = async () => {
    const { data, error } = await supabase.from("idioms").select("*").order("created_at", { ascending: false });
    if (!error && data) setRows(data as IdiomRow[]);
    setLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data hanya tersedia dari klien Supabase setelah mount
    void fetchIdioms();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { curated, mine } = useMemo(() => splitIdioms(rows), [rows]);
  const filtered = useMemo(() => filterCurated(curated, { level, q }), [curated, level, q]);
  const levels = useMemo(() => levelsPresent(curated), [curated]);

  const handleAdd = async () => {
    if (!newIdiom || !newMeaning) return;
    setSaving(true);
    const { error } = await supabase.from("idioms").insert({ idiom: newIdiom, meaning: newMeaning, origin: newOrigin, example_sentence: newExample });
    if (!error) {
      setNewIdiom("");
      setNewMeaning("");
      setNewOrigin("");
      setNewExample("");
      void fetchIdioms();
    } else {
      Swal.fire({ title: "Informasi", text: String("Gagal menyimpan idiom: " + error.message), icon: "warning", confirmButtonColor: "#2fa16b" });
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("idioms").delete().eq("id", id);
    if (!error) setRows((prev) => prev.filter((i) => i.id !== id));
  };

  // "Simpan ke Kata": idiom kurasi masuk ke vocabulary (jadwal ulang), arti Indonesia sebagai definisi
  const saveToKata = async (r: IdiomRow) => {
    setSavingId(r.id);
    try {
      const res = await fetch("/api/vocabulary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word: r.idiom, definition: r.meaning_id || r.meaning || "", contextSentence: r.example_sentence || null, contextSource: "Idiom" }),
      });
      if (res.ok) setSavedIds((prev) => new Set(prev).add(r.id));
    } finally {
      setSavingId(null);
    }
  };

  const chip = (active: boolean) =>
    `inline-flex items-center min-h-[44px] px-4 rounded-full text-sm font-bold border ${active ? "bg-brand-solid text-on-brand border-brand" : "bg-card text-muted-foreground border-border hover:bg-muted"}`;
  const input = "w-full bg-background border border-border rounded-control p-3 focus:ring-1 focus:ring-brand outline-none";

  return (
    <div className="mx-auto w-full max-w-[960px] px-4 md:px-6 pt-6 pb-24 lg:pb-12">
      <PageTitle title="Idiom" kala={<Kala pose="membaca" size={88} />}>Ungkapan Inggris dengan arti Indonesia, contoh, level, dan sumber kamusnya.</PageTitle>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-brand-ink" aria-label="Memuat" /></div>
      ) : (
        <>
          <section aria-labelledby="daftar-idiom">
            <h2 id="daftar-idiom" className="font-serif text-2xl font-medium text-foreground">Daftar idiom</h2>
            {curated.length === 0 ? (
              <p className="text-muted-foreground mt-2">Daftar idiom sedang disiapkan. Sementara itu kamu bisa menambah idiom sendiri di bawah.</p>
            ) : (
              <>
                <p className="text-muted-foreground mt-1 nums">{curated.length} idiom, diperiksa dari kamus terbitan.</p>
                <form role="search" onSubmit={(e) => e.preventDefault()} className="relative mt-4 max-w-xl">
                  <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input
                    type="search"
                    value={q}
                    onChange={(e) => {
                      setQ(e.target.value);
                      setShown(PAGE_SIZE);
                    }}
                    aria-label="Cari idiom"
                    placeholder="Cari idiom atau artinya"
                    className="w-full min-h-[48px] bg-card border border-foreground/20 rounded-control pl-10 pr-4 text-foreground focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                  />
                </form>
                <div role="group" aria-label="Saring level" className="flex flex-wrap gap-2 mt-3">
                  <button type="button" aria-pressed={level === null} onClick={() => { setLevel(null); setShown(PAGE_SIZE); }} className={chip(level === null)}>Semua</button>
                  {levels.map((l) => (
                    <button key={l} type="button" aria-pressed={level === l} onClick={() => { setLevel(l); setShown(PAGE_SIZE); }} className={chip(level === l)}>{l}</button>
                  ))}
                </div>

                {filtered.length === 0 ? (
                  <p role="status" className="mt-6 text-muted-foreground">Tidak ada idiom yang cocok. Coba kata lain atau level lain.</p>
                ) : (
                  <ul className="mt-5 grid gap-4">
                    {filtered.slice(0, shown).map((r) => {
                      const lvl = levelLabel(r);
                      const reg = registerLabel(r.register);
                      const links = sourceLinks(r);
                      const saved = savedIds.has(r.id);
                      return (
                        <li key={r.id} className="bg-card border border-border rounded-card p-5">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <h3 className="font-serif text-2xl font-medium text-foreground">{r.idiom}</h3>
                            <span className="flex flex-wrap gap-2 text-xs font-semibold">
                              {lvl && <span className="px-2.5 py-1 rounded-full bg-brand-tint text-brand-ink border border-brand-ink/30">{lvl}</span>}
                              {reg && <span className="px-2.5 py-1 rounded-full bg-muted text-foreground border border-border">{reg}</span>}
                            </span>
                          </div>
                          {r.meaning_id && <p className="text-foreground font-semibold mt-2">{r.meaning_id}</p>}
                          {r.meaning && <p className="text-muted-foreground mt-1">{r.meaning}</p>}
                          {r.example_sentence && <p className="mt-3 pl-3 border-l-2 border-foreground/40 italic font-serif text-foreground/90">{r.example_sentence}</p>}
                          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                            {links.length > 0 && (
                              <p className="text-sm text-muted-foreground">
                                Sumber:{" "}
                                {links.map((s, i) => (
                                  <span key={s.url}>
                                    {i > 0 && ", "}
                                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-ink underline underline-offset-2">{s.name}</a>
                                  </span>
                                ))}
                              </p>
                            )}
                            <Button
                              type="button"
                              variant="secondary"
                              onClick={() => saveToKata(r)}
                              disabled={saved}
                              loading={savingId === r.id}
                              className="ml-auto min-h-[44px]"
                            >
                              {saved ? <Check className="w-4 h-4" aria-hidden="true" /> : <BookmarkPlus className="w-4 h-4" aria-hidden="true" />}
                              {saved ? "Tersimpan di Kata" : "Simpan ke Kata"}
                            </Button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {filtered.length > shown && (
                  <div className="flex justify-center mt-6">
                    <Button variant="secondary" onClick={() => setShown((n) => n + PAGE_SIZE)}>Tampilkan lebih banyak</Button>
                  </div>
                )}
              </>
            )}
          </section>

          <section aria-labelledby="idiom-milikku" className="mt-14">
            <h2 id="idiom-milikku" className="font-serif text-2xl font-medium text-foreground">Idiom milikku</h2>
            <p className="text-muted-foreground mt-1">Idiom yang kamu temukan sendiri. Hanya kamu yang melihatnya.</p>
            <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-1 bg-card border border-border rounded-card p-5 h-max">
                <h3 className="text-lg font-semibold text-foreground mb-3">Tambah idiom</h3>
                <div className="space-y-3">
                  <div>
                    <label htmlFor="idiom-baru" className="block text-sm font-semibold text-muted-foreground mb-1">Idiom</label>
                    <input id="idiom-baru" value={newIdiom} onChange={(e) => setNewIdiom(e.target.value)} placeholder="Contoh: bite the bullet" className={input} />
                  </div>
                  <div>
                    <label htmlFor="idiom-makna" className="block text-sm font-semibold text-muted-foreground mb-1">Makna</label>
                    <textarea id="idiom-makna" value={newMeaning} onChange={(e) => setNewMeaning(e.target.value)} placeholder="Menghadapi hal sulit dengan berani" className={`${input} resize-none`} rows={2} />
                  </div>
                  <div>
                    <label htmlFor="idiom-asal" className="block text-sm font-semibold text-muted-foreground mb-1">Asal usul</label>
                    <input id="idiom-asal" value={newOrigin} onChange={(e) => setNewOrigin(e.target.value)} placeholder="Boleh dikosongkan" className={input} />
                  </div>
                  <div>
                    <label htmlFor="idiom-contoh" className="block text-sm font-semibold text-muted-foreground mb-1">Contoh kalimat</label>
                    <textarea id="idiom-contoh" value={newExample} onChange={(e) => setNewExample(e.target.value)} placeholder="I had to bite the bullet and apologise." className={`${input} resize-none`} rows={2} />
                  </div>
                  <Button onClick={handleAdd} disabled={!newIdiom || !newMeaning} loading={saving} className="w-full min-h-[48px]">
                    <Plus className="w-4 h-4" aria-hidden="true" /> Simpan idiom
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-2 space-y-3">
                {mine.length === 0 ? (
                  <p className="text-muted-foreground">Belum ada idiom milikmu.</p>
                ) : (
                  mine.map((idiom) => (
                    <div key={idiom.id} className="bg-card border border-border rounded-card p-5 relative">
                      <button type="button" onClick={() => handleDelete(idiom.id)} aria-label={`Hapus idiom ${idiom.idiom}`} className="absolute top-2 right-2 w-11 h-11 flex items-center justify-center text-muted-foreground hover:text-danger">
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <h3 className="text-xl font-serif font-medium text-foreground pr-10">{idiom.idiom}</h3>
                      {idiom.meaning && <p className="text-foreground mt-1">{idiom.meaning}</p>}
                      {idiom.origin && <p className="text-sm text-muted-foreground mt-2">Asal usul: {idiom.origin}</p>}
                      {idiom.example_sentence && <p className="mt-3 pl-3 border-l-2 border-foreground/40 italic font-serif text-foreground/90">{idiom.example_sentence}</p>}
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
