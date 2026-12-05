import Kala from "@/components/illustrations/Kala";
import LessonMarkdown from "@/components/study/LessonMarkdown";

/** Kotak "Kenapa ini penting?" (K19), dengan Kala kecil di pojok. Hanya dirender bila pelajaran punya bagiannya. */
export default function WhyBox({ children }: { children: string }) {
  return (
    <aside aria-labelledby="kenapa-penting" className="relative my-6 rounded-card border border-brand-solid/40 bg-brand-tint/50 p-5 pr-20">
      <h2 id="kenapa-penting" className="font-serif text-xl font-medium text-foreground">Kenapa ini penting?</h2>
      <div className="mt-1 [&>div]:max-w-none [&_p]:my-2">
        <LessonMarkdown>{children}</LessonMarkdown>
      </div>
      <span className="absolute right-3 top-3">
        <Kala pose="berpikir" size={56} />
      </span>
    </aside>
  );
}
