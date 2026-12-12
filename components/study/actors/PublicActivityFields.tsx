"use client";
import { useState } from "react";
import type { PublicExercise } from "@/lib/lesson-journey/contracts";
import type { ExerciseResponse } from "@/lib/exercises/types";
const control = "min-h-11 rounded-control border border-border bg-background p-3 text-foreground";
export function initialResponse(e: PublicExercise): ExerciseResponse {
  return e.type === "mcq" ? {choice:""} : e.type === "cloze" ? {blanks:(e.prompt.text.match(/___/g)??[]).map(()=>"")} : e.type === "order" ? {order:[]} : {pairs:{}};
}
export function responseReady(e: PublicExercise, r: ExerciseResponse) {
  if (e.type === "mcq") return "choice" in r && !!r.choice;
  if (e.type === "cloze") return "blanks" in r && r.blanks.every(v=>v.trim());
  if (e.type === "order") return "order" in r && r.order.length === e.prompt.tokens.length;
  return "pairs" in r && e.prompt.lefts.every(k=>r.pairs[k]) && new Set(Object.values(r.pairs)).size === e.prompt.rights.length;
}
export default function PublicActivityFields({exercise:e,response:r,onChange,disabled}: {exercise:PublicExercise;response:ExerciseResponse;onChange:(r:ExerciseResponse)=>void;disabled:boolean}) {
  const [placed,setPlaced] = useState<number[]>([]);
  if(e.type === "mcq") return <fieldset disabled={disabled} className="space-y-3"><legend className="font-semibold mb-3">{e.prompt.question}</legend>{e.prompt.options.map(option=><label key={option} className={`${control} flex gap-3 items-center cursor-pointer`}><input type="radio" name={e.id} checked={"choice" in r && r.choice===option} onChange={()=>onChange({choice:option})}/><span>{option}</span></label>)}</fieldset>;
  if(e.type === "cloze" && "blanks" in r) return <fieldset disabled={disabled}><legend className="font-semibold mb-3">Lengkapi bagian kosong.</legend><p className="leading-loose">{e.prompt.text.split("___").map((part,i)=><span key={i}>{part}{i<r.blanks.length && <input aria-label={`Isian ${i+1}`} value={r.blanks[i]} maxLength={300} onChange={event=>onChange({blanks:r.blanks.map((v,n)=>n===i?event.target.value:v)})} className={`${control} w-24 mx-1`} autoComplete="off"/>}</span>)}</p>{e.prompt.hint&&<p className="text-sm text-muted-foreground mt-2">{e.prompt.hint}</p>}</fieldset>;
  if(e.type === "order") {
    const tokens=e.prompt.tokens;
    const place=(next:number[])=>{setPlaced(next);onChange({order:next.map(i=>tokens[i])});};
    return <fieldset disabled={disabled}><legend className="font-semibold mb-3">Susun kalimat dengan tombol kata.</legend>{e.prompt.hint&&<p className="mb-3">{e.prompt.hint}</p>}<div className="min-h-16 flex flex-wrap gap-2 border border-dashed rounded-control p-3" aria-label="Susunan jawaban">{placed.map((idx,pos)=><button type="button" key={idx} className={control} aria-label={`${tokens[idx]}, posisi ${pos+1}. Kembalikan`} onClick={()=>place(placed.filter((_,i)=>i!==pos))}>{tokens[idx]}</button>)}</div><div className="flex flex-wrap gap-2 mt-3" aria-label="Kata tersedia">{tokens.map((token,i)=>!placed.includes(i)&&<button type="button" key={i} className={control} onClick={()=>place([...placed,i])}>{token}</button>)}</div></fieldset>;
  }
  if(e.type === "match" && "pairs" in r) return <fieldset disabled={disabled}><legend className="font-semibold mb-3">{e.prompt.instruction??"Pasangkan kedua bagian."}</legend><div className="space-y-3">{e.prompt.lefts.map(left=><label key={left} className="flex flex-wrap items-center gap-3"><span className="min-w-16">{left}</span><select aria-label={`Pasangan untuk ${left}`} value={r.pairs[left]??""} className={`${control} min-w-0 flex-1`} onChange={event=>onChange({pairs:{...r.pairs,[left]:event.target.value}})}><option value="">Pilih pasangan</option>{e.prompt.rights.map(right=><option key={right}>{right}</option>)}</select></label>)}</div><p className="text-sm text-muted-foreground mt-2">Gunakan setiap pasangan satu kali.</p></fieldset>;
  return null;
}
