import Link from "next/link";
import { ChevronRight } from "lucide-react";

/** Tautan Berikutnya (K19): kartu besar menuju pelajaran selanjutnya. Urutan hanya saran, tidak ada yang dikunci. */
export default function NextLesson({ href, title, where, code }: { href: string; title: string; where?: string; code?: string }) {
  return (
    <Link href={href} className="group flex items-center gap-4 rounded-card border-2 border-foreground bg-card p-5 min-h-[72px] hover:bg-brand-tint/40 transition-colors">
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-semibold text-brand-ink">Berikutnya</span>
        <span className="block font-serif text-xl font-medium leading-tight text-foreground">
          {code && <span className="text-muted-foreground nums">{code} · </span>}
          {title}
        </span>
        {where && <span className="block text-sm text-muted-foreground">{where}</span>}
      </span>
      <ChevronRight className="w-5 h-5 text-brand-ink shrink-0" aria-hidden="true" />
    </Link>
  );
}
