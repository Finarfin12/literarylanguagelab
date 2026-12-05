import Link from "next/link";
import { ChevronRight } from "lucide-react";
import Kala from "@/components/illustrations/Kala";
import { Badge, Card, Eyebrow } from "@/components/ui/primitives";
import type { VocabHub } from "@/lib/vocab-hub";

/** Tampilan hub Kata. Murni presentasi: data dari lib/vocab-hub.ts, supaya mudah diuji visual. */
export default function VocabHubView({ hub }: { hub: VocabHub }) {
  return (
    <div className="mx-auto w-full max-w-[960px] px-4 md:px-6 pt-6 pb-24 lg:pb-12">
      <header className="mb-6 flex items-center gap-4">
        <Kala pose={hub.saved === 0 ? "tidur" : hub.due > 0 ? "menyapa" : "membaca"} size={88} />
        <div className="min-w-0 flex-1">
          <Eyebrow>Kata</Eyebrow>
          <h1 className="font-serif text-[28px] md:text-4xl font-medium leading-[1.15] text-foreground mt-1">Kata</h1>
          <p className="text-muted-foreground mt-2 max-w-xl">{hub.summary}</p>
        </div>
      </header>

      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {hub.cards.map((c) => {
          const body = (
            <>
              <div className="flex items-start justify-between gap-3">
                <p className="font-serif text-xl font-medium leading-tight text-foreground">{c.title}</p>
                {c.badge && <Badge tone="muted">{c.badge}</Badge>}
                {c.count !== undefined && (
                  <span className="text-right shrink-0">
                    <span className="block font-serif text-2xl font-medium leading-none text-foreground nums">{c.count}</span>
                    <span className="block text-[11px] text-muted-foreground">{c.countLabel}</span>
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground mt-2">{c.description}</p>
            </>
          );
          return (
            <li key={c.key}>
              {c.href ? (
                <Link href={c.href} className="flex items-center gap-3 h-full min-h-[88px] p-5 rounded-card border border-border bg-card hover:border-brand-solid transition-colors">
                  <span className="flex-1 min-w-0">{body}</span>
                  <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
                </Link>
              ) : (
                <div className="h-full min-h-[88px] p-5 rounded-card border border-dashed border-border bg-card/60" aria-disabled="true">
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <Card className="mt-6">
        <p className="text-sm text-muted-foreground">
          Kata yang kamu simpan dari bacaan berkumpul di sini dan diulang otomatis di Review pada waktu yang pas.
        </p>
      </Card>
    </div>
  );
}
