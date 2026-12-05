"use client";

import { useEffect, useRef } from "react";
import { KALA_SVG, type KalaPose } from "./kala-svg";

export type { KalaPose };

interface KalaProps {
  pose: KalaPose;
  /** Sisi gambar dalam piksel (persegi). */
  size?: number;
  /** Beri nama bila gambarnya bermakna; tanpa nama, gambar dianggap hiasan dan disembunyikan dari pembaca layar. */
  label?: string;
  className?: string;
  /** Animasi (kedip, lambai) berjalan sekali lalu berhenti di pose diam (D7). Bawaan: ya. */
  playOnce?: boolean;
}

/**
 * Maskot Kala (00-Konsep §Sistem ilustrasi). SVG disisipkan inline dari public/illustrations/kala-*.svg
 * (lewat components/illustrations/kala-svg.ts). Animasi SMIL (kedip, lambai) dihentikan bila pengguna memilih
 * prefers-reduced-motion. Mode gelap: garis tinta tenggelam di latar gelap, jadi Kala duduk di atas medali krem
 * #EDE6D6 bersudut 28px.
 */
export default function Kala({ pose, size = 120, label, className = "", playOnce = true }: KalaProps) {
  const host = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const svg = host.current?.querySelector("svg");
    if (!svg || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stop: ReturnType<typeof setTimeout> | undefined;
    const apply = () => {
      clearTimeout(stop);
      if (mq.matches) {
        svg.setCurrentTime(0);
        svg.pauseAnimations();
      } else {
        svg.unpauseAnimations();
        // Satu putaran lambai (3 detik) lalu diam; tidak ada gerak berulang tanpa henti
        if (playOnce) {
          stop = setTimeout(() => {
            svg.setCurrentTime(0);
            svg.pauseAnimations();
          }, 3100);
        }
      }
    };
    apply();
    mq.addEventListener("change", apply);
    return () => {
      clearTimeout(stop);
      mq.removeEventListener("change", apply);
    };
  }, [pose, playOnce]);

  return (
    <span
      ref={host}
      data-kala={pose}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      // Padding medali dalam piksel (bukan persen: persen padding mengikuti lebar induk, bukan lebar Kala)
      style={{ width: size, height: size, ["--kala-pad" as string]: `${Math.round(size * 0.06)}px` }}
      className={`inline-block shrink-0 align-middle [&>svg]:block [&>svg]:h-full [&>svg]:w-full dark:rounded-[28px] dark:bg-[#EDE6D6] dark:p-[var(--kala-pad)] ${className}`}
      // Isi berasal dari berkas SVG milik repo ini (bukan masukan pengguna).
      dangerouslySetInnerHTML={{ __html: KALA_SVG[pose] }}
    />
  );
}
