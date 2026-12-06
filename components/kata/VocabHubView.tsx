import Link from "next/link";
import { ChevronRight } from "lucide-react";
import Kala from "@/components/illustrations/Kala";
import { ButtonLink } from "@/components/ui/primitives";
import FocusCard from "@/components/learn/FocusCard";
import PageTitle from "@/components/PageTitle";
import KataTabs from "@/components/kata/KataTabs";
import { KATA_TOOLS } from "@/lib/kata-tabs";
import AskKalaCard from "@/components/kala-chat/AskKalaCard";
import type { VocabHub } from "@/lib/vocab-hub";

/** Tampilan hub Kata. Murni presentasi: data dari lib/vocab-hub.ts. Review jadi fokus, pintu lain daftar ringkas (S6). */
export default function VocabHubView({ hub }: { hub: VocabHub }) {
  const { focus } = hub;
  return (
    <div className="mx-auto w-full max-w-[960px] px-4 md:px-6 pt-6 pb-24 lg:pb-12">
      <PageTitle title="Kata" kala={<Kala pose={hub.saved === 0 ? "berpikir" : "membaca"} size={88} />}>{hub.summary}</PageTitle>
      <KataTabs active="kata" />

      <FocusCard role="region" aria-labelledby="fokus-review" className="mb-8">
        <h2 id="fokus-review" className="sr-only">Review</h2>
        {focus.cta ? (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <p className="font-serif text-[48px] md:text-[56px] font-medium leading-none text-foreground nums">{focus.headline}</p>
            <p className="flex-1 min-w-[200px] text-foreground">{focus.note}</p>
            <ButtonLink href={focus.href} className="w-full sm:w-auto min-h-[48px] px-6">{focus.cta}</ButtonLink>
          </div>
        ) : (
          <div>
            <p className="font-serif text-2xl font-medium text-foreground">{focus.headline}</p>
            <p className="text-muted-foreground mt-1">{focus.note}</p>
            {focus.fallback && (
              <Link href={focus.fallback.href} className="inline-flex items-center gap-1 min-h-[44px] mt-2 font-semibold text-brand-ink">
                {focus.fallback.label} <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        )}
      </FocusCard>

      <div className="mb-8"><AskKalaCard variant="kata" /></div>

      <ul className="border-t border-rule">
        {hub.cards.map((c) => {
          const body = (
            <>
              <span className="flex-1 min-w-0">
                <span className="block font-semibold text-foreground">{c.title}</span>
                <span className="block text-sm text-muted-foreground leading-snug">{c.description}</span>
              </span>
              {c.count !== undefined && <span className="font-serif text-xl text-foreground nums shrink-0">{c.count}</span>}
              {c.badge && <span className="text-sm text-muted-foreground shrink-0">{c.badge}</span>}
            </>
          );
          return (
            <li key={c.key} className="border-b border-rule">
              {c.href ? (
                <Link href={c.href} className="flex items-center gap-3 min-h-[64px] py-3 px-1 hover:bg-muted/60 transition-colors">
                  {body}
                  <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
                </Link>
              ) : (
                <div className="flex items-center gap-3 min-h-[64px] py-3 px-1 text-muted-foreground">{body}</div>
              )}
            </li>
          );
        })}
      </ul>

      <section aria-labelledby="alat-kata" className="mt-10">
        <h2 id="alat-kata" className="font-serif text-2xl font-medium text-foreground">Alat kata</h2>
        <p className="text-muted-foreground mt-1">Untuk mencari padanan, nuansa, dan asal-usul sebuah kata.</p>
        <ul className="mt-3 border-t border-rule">
          {KATA_TOOLS.map((t) => (
            <li key={t.path} className="border-b border-rule">
              <Link href={t.path} className="flex items-center gap-3 min-h-[56px] py-2 px-1 hover:bg-muted/60 transition-colors">
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-foreground">{t.name}</span>
                  <span className="block text-sm text-muted-foreground leading-snug">{t.description}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
