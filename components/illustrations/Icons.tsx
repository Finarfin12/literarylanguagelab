import Image from "next/image";

export const LEVEL_ICON_CODES = ["a0", "a1", "a2", "b1", "b2", "c1"] as const;
export const STAGE_ICON_CODES = ["fondasi", "transisi", "pendalaman", "lanjut"] as const;

/** Ikon level (A0-C1). Hiasan: alt kosong, nama level sudah tertulis di teks sebelahnya. */
export function LevelIcon({ level, size = 44, className = "" }: { level: string; size?: number; className?: string }) {
  const code = level.toLowerCase();
  if (!(LEVEL_ICON_CODES as readonly string[]).includes(code)) return null;
  return <Image src={`/illustrations/level-${code}.svg`} alt="" width={size} height={size} unoptimized className={`shrink-0 ${className}`} />;
}

/** Ikon tahap Modul Belajar (Fondasi, Transisi, Pendalaman, Lanjut). Hiasan. */
export function StageIcon({ stage, size = 44, className = "" }: { stage: string; size?: number; className?: string }) {
  if (!(STAGE_ICON_CODES as readonly string[]).includes(stage)) return null;
  return <Image src={`/illustrations/tahap-${stage}.svg`} alt="" width={size} height={size} unoptimized className={`shrink-0 ${className}`} />;
}
