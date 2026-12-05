import Link from "next/link";
import { KATA_TABS, type KataTabKey } from "@/lib/kata-tabs";

/** Tab bagian Kata. Tautan biasa (tiap tab punya URL sendiri), tab aktif ditandai aria-current dan garis tinta di bawahnya. */
export default function KataTabs({ active }: { active: KataTabKey }) {
  return (
    <nav aria-label="Bagian Kata" className="mb-6 -mx-4 px-4 md:mx-0 md:px-0 overflow-x-auto border-b border-rule">
      <ul className="flex gap-1 min-w-max">
        {KATA_TABS.map((t) => {
          const on = t.key === active;
          return (
            <li key={t.key}>
              <Link
                href={t.href}
                aria-current={on ? "page" : undefined}
                title={t.description}
                className={`inline-flex items-center min-h-[44px] px-4 -mb-px border-b-2 font-semibold transition-colors ${on ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
