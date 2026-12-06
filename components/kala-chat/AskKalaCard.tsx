import Link from "next/link";
import Kala from "@/components/illustrations/Kala";
import { loadKalaStarters } from "@/lib/kala-starters-server";
import { kalaStarterHref } from "@/lib/kala-entry";

export default async function AskKalaCard({ variant }: { variant: "home" | "kata" }) {
  const home = variant === "home";
  const { starters } = await loadKalaStarters({ count: home ? 2 : 1, categories: home ? undefined : ["kosakata"], includePersonal: false });
  const titleId = "ask-kala-" + variant;
  return (
    <section aria-labelledby={titleId} className="min-w-0 rounded-card border border-border bg-card p-4 md:p-5">
      <div className="flex items-center gap-3">
        <Kala pose="menyapa" size={64} className="shrink-0" />
        <div className="min-w-0">
          <h2 id={titleId} className="font-serif text-2xl font-medium text-foreground">{home ? "Tanya Kala" : "Tanya Kala soal kata"}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{home ? "Tanya arti kata, grammar, atau isi bacaan." : "Bingung arti, pemakaian, atau beda dua kata? Tanya Kala."}</p>
        </div>
      </div>
      {home ? (
        <Link href="/lingowise?fokus=1" className="mt-3 flex min-h-12 items-center rounded-control border border-border bg-background px-3 text-muted-foreground focus-visible:outline-2 focus-visible:outline-brand">Tulis pertanyaanmu…</Link>
      ) : (
        <form action="/lingowise/kata" method="get" className="mt-3 flex gap-2">
          <label htmlFor="kala-word" className="sr-only">Kata atau frasa</label>
          <input id="kala-word" name="kata" maxLength={60} placeholder="Kata atau frasa" className="min-w-0 flex-1 min-h-12 rounded-control border border-border bg-background px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-brand" />
          <button type="submit" className="min-h-12 min-w-16 rounded-control bg-brand-solid px-4 font-semibold text-on-brand hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-brand">Tanya</button>
        </form>
      )}
      <div className="mt-2 flex flex-wrap gap-2" aria-label="Contoh pertanyaan">
        {starters.map(starter => (
          <Link key={starter.id} href={kalaStarterHref(starter.text)} className="flex min-h-11 max-w-full items-center rounded-control border border-border px-3 py-2 text-sm text-brand-ink hover:bg-brand-tint focus-visible:outline-2 focus-visible:outline-brand">{starter.text}</Link>
        ))}
      </div>
    </section>
  );
}
