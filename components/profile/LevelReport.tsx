"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import FocusCard from "@/components/learn/FocusCard";
import { ButtonLink, ProgressBar } from "@/components/ui/primitives";
import { CEFR_NOTE, skillNextStep, type EvidenceSkill } from "@/lib/evidence-labels";
import { LEVEL_NAMES } from "@/lib/learning-path";

export interface LevelSummary {
  schemaReady: boolean;
  level: string | null;
  skills?: { skill: string; label: string; level: string; lastSource: string | null; lastAt: string | null }[];
  readiness?: { level: string; target: string | null; ready: boolean; criteria: { key: string; label: string; met: boolean; progressText: string; percent?: number }[] };
  test?: { allowed: boolean; daysLeft: number; nextAt: string | null; canStart: boolean; ready?: boolean; nextText?: string | null };
}

/**
 * Rapor level (R2): satu kartu fokus yang menggabungkan level sekarang, lima keterampilan dengan kemajuan dan satu langkah
 * berikutnya, serta Tes Naik Level yang selalu bisa diambil (R4; kesiapan hanya informasi, hanya masa jeda yang menahan).
 */
export default function LevelReport({ level }: { level: string | null }) {
  const [data, setData] = useState<LevelSummary | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/levels/summary")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled) return;
        if (d) setData(d);
        else setFailed(true);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const shownLevel = data?.level ?? level;
  const ready = !!data && data.schemaReady && !!data.level && !!data.skills && !!data.readiness;

  return (
    <FocusCard role="region" aria-labelledby="rapor-level" className="mt-2">
      <h2 id="rapor-level" className="sr-only">Rapor level</h2>
      {shownLevel ? (
        <div>
          <p className="font-serif text-[40px] md:text-[48px] font-medium leading-none text-foreground">
            {shownLevel} <span className="text-muted-foreground text-[28px] md:text-[32px]">· {LEVEL_NAMES[shownLevel] ?? ""}</span>
          </p>
          <p className="text-muted-foreground mt-2">{CEFR_NOTE} Level tidak turun otomatis.</p>
        </div>
      ) : (
        <div>
          <p className="font-serif text-2xl font-medium text-foreground">Levelmu belum diketahui</p>
          <p className="text-muted-foreground mt-1">Placement Test singkat membantu menentukan titik mulai belajar.</p>
          <ButtonLink href="/english-lab/placement-test" className="mt-3 min-h-[48px] px-6">Ikuti Placement Test</ButtonLink>
        </div>
      )}

      {shownLevel && !ready && (
        <p className="text-sm text-muted-foreground mt-4" role="status">
          {data || failed ? "Rincian per keterampilan belum tersedia saat ini." : "Memuat rincian keterampilan"}
        </p>
      )}

      {ready && data?.skills && data.readiness && (
        <>
          <ul className="mt-5 border-t border-rule">
            {data.skills.map((s) => {
              const crit = data.readiness!.criteria.find((c) => c.key === s.skill);
              const step = skillNextStep(s.skill as EvidenceSkill, data.readiness!.target);
              return (
                <li key={s.skill} className="border-b border-rule py-4 grid gap-x-4 gap-y-1 sm:grid-cols-[170px_1fr] items-start">
                  <div className="flex items-baseline gap-3 sm:block">
                    <p className="font-semibold text-foreground">{s.label}</p>
                    <p className="text-sm text-brand-ink font-bold nums">{s.level}</p>
                  </div>
                  <div className="min-w-0">
                    {crit && data.readiness!.target ? (
                      <>
                        <ProgressBar value={crit.percent ?? (crit.met ? 100 : 0)} label={`${s.label}: menuju ${data.readiness!.target}`} />
                        <p className="text-sm text-foreground mt-1">{crit.met ? "Syarat terpenuhi." : crit.progressText}</p>
                        <p className="text-sm text-muted-foreground">{crit.label}</p>
                      </>
                    ) : (
                      <p className="text-sm text-muted-foreground">Level tertinggi sudah tercapai.</p>
                    )}
                    <p className="text-sm text-muted-foreground mt-1">{s.lastSource ? `Latihan terakhir: ${s.lastSource}` : "Belum ada latihan yang tercatat."}</p>
                    <Link href={step.href} className="inline-flex items-center min-h-[44px] font-semibold text-brand-ink">{step.label}</Link>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-5">
            {data.readiness.target ? (
              <>
                <h3 className="font-serif text-xl font-medium text-foreground">Tes Naik Level ke {data.readiness.target}</h3>
                <p className="text-muted-foreground mt-1">Kamu bisa ikut tes kapan saja. Tanda di atas membantu memperkirakan kesiapanmu.</p>
                {data.test?.canStart ? (
                  <ButtonLink href="/english-lab/level-test" className="mt-3 min-h-[48px] px-6">Ikut Tes Naik Level</ButtonLink>
                ) : (
                  <p role="status" className="mt-3 font-semibold text-foreground">{data.test?.nextText ?? "Tes berikutnya belum bisa diambil."}</p>
                )}
              </>
            ) : (
              <p className="text-muted-foreground">Kamu sudah di level tertinggi (C2).</p>
            )}
          </div>
        </>
      )}
    </FocusCard>
  );
}
