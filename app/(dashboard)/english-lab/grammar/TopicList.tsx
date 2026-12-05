"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronRight, Circle, RefreshCw } from "lucide-react";
import { loadGrammarProgressSynced, readDoneSlugs } from "@/lib/grammar-progress";
import { dueGrammarTopics, mergeDoneSlugs } from "@/lib/exercises/review";
import { ProgressBar } from "@/components/ui/primitives";
import { grammarGroupOf, groupGrammarTopics } from "@/lib/kata-tabs";
import { TOPIC_FILTERS, filterTopics, levelProgressText, topicProgress, type TopicFilter } from "@/lib/topic-filter";

export interface TopicSummary {
  slug: string;
  title: string;
  cefr_level: string;
  sort_order: number;
  summary_id: string;
}

export default function TopicList({ topics }: { topics: TopicSummary[] }) {
  const [done, setDone] = useState<Set<string>>(new Set());
  const [due, setDue] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<TopicFilter>("semua");

  useEffect(() => {
    let cancelled = false;
    const slugs = topics.map((t) => t.slug);
    // Membaca localStorage hanya mungkin setelah mount
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sumber data hanya ada di browser
    setDone(new Set(readDoneSlugs(slugs)));
    // Fase 15: database (bila migrasi 0012 sudah dijalankan) menggantikan localStorage; status lama dipindahkan sekali
    loadGrammarProgressSynced(slugs).then((rows) => {
      if (cancelled || rows === null) return;
      setDone(mergeDoneSlugs(rows, []));
      setDue(new Set(dueGrammarTopics(rows, new Date()).map((r) => r.topic_slug)));
    });
    return () => {
      cancelled = true;
    };
  }, [topics]);

  const progress = topicProgress(topics, done);
  const visible = filterTopics(topics, done, filter);

  return (
    <div className="space-y-8">
      {/* Fase 23.5: progres total dan filter Semua / Belum / Selesai */}
      <div className="rounded-card border border-border bg-card p-4">
        <p className="font-bold text-foreground nums">{progress.text}</p>
        <ProgressBar value={progress.percent} label={`Progres grammar: ${progress.text}`} className="mt-2" />
        <div role="group" aria-label="Filter topik" className="flex flex-wrap gap-2 mt-4">
          {TOPIC_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={`inline-flex items-center min-h-[44px] px-4 rounded-full text-sm font-bold border ${filter === f.id ? "bg-brand-solid text-on-brand border-brand" : "bg-card text-muted-foreground border-border hover:bg-muted"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 && (
        <p role="status" className="text-sm text-muted-foreground">
          {filter === "selesai" ? "Belum ada topik yang selesai. Mulailah dari level pertama." : "Semua topik sudah selesai. Kerja bagus!"}
        </p>
      )}

      {/* Tiga kelompok dari cefr_level: Dasar (A1-A2), Intermediate (B1-B2), Pro (C1-C2). Kelompok tanpa topik tidak tampil. */}
      {groupGrammarTopics(topics).map(({ group, topics: allInGroup }) => {
        const inGroup = visible.filter((t) => (grammarGroupOf(t.cefr_level) ?? "dasar") === group.key);
        if (inGroup.length === 0) return null;
        const doneCount = allInGroup.filter((t) => done.has(t.slug)).length;
        return (
          <section key={group.key} id={group.key} aria-labelledby={`grup-${group.key}`} className="scroll-mt-20">
            <h2 id={`grup-${group.key}`} className="flex flex-wrap items-baseline gap-x-3 text-xl font-medium font-serif mb-3">
              {group.title}
              <span className="text-sm font-sans font-semibold text-muted-foreground">{group.range}</span>
              <span className="text-sm font-sans font-semibold text-muted-foreground nums">{levelProgressText(doneCount, allInGroup.length)}</span>
            </h2>
            <ul className="divide-y divide-border bg-card border border-border rounded-card overflow-hidden">
              {inGroup.map((t) => {
                const isDone = done.has(t.slug);
                const isDue = isDone && due.has(t.slug);
                return (
                  <li key={t.slug}>
                    <Link href={isDue ? `/english-lab/grammar/${t.slug}?review=1` : `/english-lab/grammar/${t.slug}`} className="flex items-center gap-3 px-4 min-h-[64px] py-2 hover:bg-muted transition-colors">
                      {isDone ? <CheckCircle2 className="w-5 h-5 text-brand-ink shrink-0" aria-label="Selesai" /> : <Circle className="w-5 h-5 text-muted-foreground shrink-0" aria-label="Belum selesai" />}
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold text-foreground">{t.sort_order}. {t.title} <span className="font-semibold text-xs text-muted-foreground">{t.cefr_level}</span></span>
                        <span className="block text-xs text-muted-foreground line-clamp-1">{t.summary_id}</span>
                      </span>
                      {isDue && (
                        <span className="inline-flex items-center gap-1 shrink-0 text-xs font-bold px-2 py-1 rounded-full bg-warning-tint text-warning-ink">
                          <RefreshCw className="w-3 h-3" aria-hidden="true" /> Waktunya diulang
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
