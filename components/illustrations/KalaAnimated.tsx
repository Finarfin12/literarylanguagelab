"use client";
import { useEffect, useRef, useState } from "react";
import { KALA_SVG } from "./kala-svg";
import { KALA_POSE, type KalaState } from "@/lib/kala-chat";
import styles from "./kala-animated.module.css";

export default function KalaAnimated({ state, size = 144, animations = true }: { state: KalaState; size?: number; animations?: boolean }) {
  const host = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(true);
  const [poses, setPoses] = useState({ current: state, previous: state });
  if (poses.current !== state) setPoses({ current: state, previous: poses.current });
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => { setVisible(!document.hidden); setReduced(media.matches); };
    sync();
    document.addEventListener("visibilitychange", sync);
    media.addEventListener("change", sync);
    return () => { document.removeEventListener("visibilitychange", sync); media.removeEventListener("change", sync); };
  }, []);
  const moving = visible && !reduced && animations;
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    element.dataset.blink = "false";
    if (!moving) return;
    let timeout: ReturnType<typeof setTimeout>;
    let reset: ReturnType<typeof setTimeout>;
    const blink = () => {
      timeout = setTimeout(() => {
        element.dataset.blink = "true";
        reset = setTimeout(() => { element.dataset.blink = "false"; blink(); }, 180);
      }, 4000 + Math.random() * 2000);
    };
    blink();
    return () => { clearTimeout(timeout); clearTimeout(reset); element.dataset.blink = "false"; };
  }, [moving, state]);
  return <span data-state={state} data-moving={moving} className={`relative inline-flex shrink-0 dark:rounded-[28px] dark:bg-[#EDE6D6] ${moving ? styles.motion : ""}`} style={{ width: size, height: size }}>
    {moving && poses.previous !== state && <span key={`${poses.previous}-${state}`} aria-hidden="true" className={`absolute inset-0 [&>svg]:w-full [&>svg]:h-full ${styles.previous}`} dangerouslySetInnerHTML={{ __html: KALA_SVG[KALA_POSE[poses.previous]].replace(/<animate(?:Transform)?\b[^>]*\/>/g, "") }} />}
    <span key={state} ref={host} role="img" aria-label={`Kala ${ { idle: "siap menemani", listening: "mendengarkan", thinking: "berpikir", answering: "menjawab", error: "belum bisa menjawab" }[state] }`} className={`[&>svg]:w-full [&>svg]:h-full ${styles.face} ${moving ? styles.pose : ""}`} dangerouslySetInnerHTML={{ __html: KALA_SVG[KALA_POSE[state]].replace(/<animate(?:Transform)?\b[^>]*\/>/g, "") }} />
    {state === "thinking" && <span aria-hidden="true" className={`absolute bottom-0 inset-x-0 text-center text-brand-ink ${moving ? styles.dots : ""}`}>•••</span>}
  </span>;
}
