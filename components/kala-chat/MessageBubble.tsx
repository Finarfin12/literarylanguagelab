"use client";
import { useState } from "react";
import Markdown from "@/components/ui/Markdown";
import KalaAnimated from "@/components/illustrations/KalaAnimated";
import type { KalaMessage } from "@/lib/kala-chat";
export default function MessageBubble({ message, error }: { message: KalaMessage; error?: boolean }) {
  const [copied, setCopied] = useState(false);
  return <div className={`flex gap-3 ${message.role === "user" ? "justify-end" : ""}`}>
    {message.role === "assistant" && <KalaAnimated state={error ? "error" : "idle"} size={40} animations={false} />}
    <div className={`min-w-0 max-w-[88%] rounded-card px-4 py-3 break-words ${message.role === "user" ? "bg-brand-tint text-foreground whitespace-pre-wrap" : "bg-card border border-border"}`}>
      <p className="text-xs text-muted-foreground mb-1">{message.role === "user" ? "Kamu" : "Kala"}</p>
      <div role={error ? "alert" : undefined} className={error ? "text-danger" : "text-foreground"}><Markdown>{message.content}</Markdown></div>
      {message.role === "assistant" && !error && <button className="mt-2 min-h-11 text-sm underline text-muted-foreground" onClick={async () => { try { await navigator.clipboard.writeText(message.content); setCopied(true); } catch { setCopied(false); } }} aria-label="Salin jawaban Kala">{copied ? "Tersalin" : "Salin jawaban"}</button>}
    </div>
  </div>;
}
