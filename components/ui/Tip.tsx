"use client";

import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ComponentProps, type HTMLAttributes } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { createTipController } from "@/lib/tip";

/** Shares gesture handling without wrapping the control or changing its layout. */
function useTip(tip: string) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0, below: false });
  const anchor = useRef<HTMLElement | null>(null);
  const [controller] = useState(() => createTipController({ onChange: setOpen }));
  const id = useId();
  useEffect(() => () => controller.dispose(), [controller]);
  useEffect(() => {
    if (!open) return;
    const dismiss = (e: Event) => {
      if (e.type === "keydown" && (e as KeyboardEvent).key !== "Escape") return;
      if (e.type === "pointerdown" && anchor.current?.contains(e.target as Node)) return;
      controller.dismiss();
    };
    document.addEventListener("pointerdown", dismiss, true);
    document.addEventListener("keydown", dismiss);
    window.addEventListener("scroll", dismiss, true);
    window.addEventListener("resize", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss, true);
      document.removeEventListener("keydown", dismiss);
      window.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("resize", dismiss);
    };
  }, [open, controller]);
  const place = (el: HTMLElement) => {
    anchor.current = el;
    const r = el.getBoundingClientRect();
    const below = r.top < 52;
    setPosition({ left: Math.max(116, Math.min(window.innerWidth - 116, r.left + r.width / 2)), top: below ? r.bottom + 8 : r.top - 8, below });
  };
  const events: HTMLAttributes<HTMLElement> = {
    onPointerDown: e => { place(e.currentTarget); controller.pointerDown(e.pointerType, e.clientX, e.clientY); },
    onPointerMove: e => controller.pointerMove(e.clientX, e.clientY),
    onPointerUp: () => controller.pointerUp(),
    onPointerCancel: () => controller.pointerCancel(),
    onPointerEnter: e => { place(e.currentTarget); controller.pointerEnter(e.pointerType); },
    onPointerLeave: e => { controller.pointerUp(); controller.pointerLeave(e.pointerType); },
    onFocus: e => { place(e.currentTarget); controller.focus(e.currentTarget.matches(":focus-visible")); },
    onBlur: () => controller.blur(),
    onContextMenu: e => { e.preventDefault(); },
    onClickCapture: e => { if (!controller.consumeClick()) { e.preventDefault(); e.stopPropagation(); } },
  };
  const tooltip = open ? createPortal(
    <span id={id} role="tooltip" className="fixed z-[1000] pointer-events-none max-w-[216px] rounded-control bg-foreground text-background px-3 py-2 text-center text-xs font-medium shadow-lg" style={{ left: position.left, top: position.top, transform: `translate(-50%, ${position.below ? "0" : "-100%"})` }}>{tip}</span>, document.body,
  ) : null;
  return { events, tooltip, description: open ? id : undefined };
}

function compose<T extends HTMLAttributes<HTMLElement>>(props: T, events: HTMLAttributes<HTMLElement>): T {
  const result = { ...props };
  for (const key of Object.keys(events) as (keyof HTMLAttributes<HTMLElement>)[]) {
    const original = props[key];
    const handler = events[key];
    // Event names are enumerated above; preserve the caller's handlers and drag behavior.
    Object.assign(result, { [key]: (e: React.SyntheticEvent<HTMLElement>) => {
      if (typeof handler === "function") (handler as (event: React.SyntheticEvent<HTMLElement>) => void)(e);
      if (!e.isPropagationStopped() && typeof original === "function") (original as (event: React.SyntheticEvent<HTMLElement>) => void)(e);
    } });
  }
  return result;
}

export type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "title"> & { tip: string; showLabel?: boolean; label?: string };
export function IconButton({ tip, showLabel = false, label = tip, children, ...props }: IconButtonProps) {
  const { events, tooltip, description } = useTip(tip);
  return <><button type="button" {...compose(props, events)} aria-label={tip} aria-describedby={description} style={{ ...props.style, WebkitTouchCallout: "none", userSelect: "none" }}>{children}{showLabel && <span className="sm:hidden text-[11px] leading-tight font-medium" data-icon-label>{label}</span>}</button>{tooltip}</>;
}

export function IconLink({ tip, children, ...props }: Omit<ComponentProps<typeof Link>, "title"> & { tip: string }) {
  const { events, tooltip, description } = useTip(tip);
  return <><Link {...compose(props, events)} aria-label={tip} aria-describedby={description} style={{ ...props.style, WebkitTouchCallout: "none", userSelect: "none" }}>{children}</Link>{tooltip}</>;
}
