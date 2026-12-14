"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import LessonMarkdown from "./LessonMarkdown";
import StepDiagram from "@/components/learn/StepDiagram";
import { parseLessonMarkup } from "@/lib/lesson-markup";
import { positionKey } from "@/lib/lesson-journey/contracts";
import type { ActivityResult, JourneyOperation, JourneyPresentation, JourneySummary, PublicExercise, PublicJourneySession } from "@/lib/lesson-journey/contracts";
import type { ExerciseResponse } from "@/lib/exercises/types";
import PublicActivityFields, { initialResponse, responseReady } from "./actors/PublicActivityFields";
import ReviewedLessonExamples from "@/components/morphosyntax/ReviewedLessonExamples";

const button="min-h-11 px-4 py-2 rounded-control border border-border bg-card disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2";
function Reading({markdown}:{markdown:string}) { return <>{parseLessonMarkup(markdown).blocks.map((b,i)=>b.type==="md"?<LessonMarkdown key={i}>{b.text}</LessonMarkdown>:<StepDiagram key={i} steps={b.steps}/>)}</>; }
function Activity({exercise,result,busy,onAnswer,onReveal}:{exercise:PublicExercise;result?:ActivityResult;busy:boolean;onAnswer:(r:ExerciseResponse)=>void;onReveal:()=>void}) {
  const [response,setResponse]=useState(()=>initialResponse(exercise));
  const [practice,setPractice]=useState(0),[compare,setCompare]=useState(false);
  const locked=!!result && !practice;
  return <div className="space-y-4">
    {practice>0&&<p role="status" className="text-sm text-muted-foreground">Coba lagi: latihan ulang tanpa penilaian atau pencatatan baru. Hasil pertama tetap.</p>}
    <PublicActivityFields key={`${exercise.id}:${practice}`} exercise={exercise} response={response} onChange={setResponse} disabled={locked||busy}/>
    {!locked&&<div className="flex flex-wrap gap-3"><button type="button" className={button.replace("bg-card","bg-brand-solid text-on-brand")} disabled={busy||!responseReady(exercise,response)} onClick={()=>practice?setCompare(true):onAnswer(response)}>{busy?"Menyimpan…":practice?"Bandingkan dengan penjelasan":"Periksa jawaban"}</button>{!practice&&<button type="button" className={button} disabled={busy} onClick={onReveal}>Lihat penjelasan</button>}</div>}
    {result&&(!practice||compare)&&<div role="status" className="rounded-control border border-brand/30 bg-brand-tint p-4"><p className="font-semibold">{practice?"Bandingkan jawabanmu; latihan ulang ini tidak diberi nilai.":result.assisted?"Penjelasan dibuka. Aktivitas ini tidak dihitung sebagai jawaban mandiri.":result.grade?.correct?"Jawaban tepat.":"Belum tepat. Baca alasannya, lalu kamu dapat melanjutkan."}</p><p className="mt-2 whitespace-pre-line">{result.rationale}</p>{result.grade&&<p className="mt-2 text-sm whitespace-pre-line">Contoh jawaban: {result.grade.expected}</p>}</div>}
    {result&&!practice&&<button className={button} type="button" onClick={()=>{setPractice(n=>n+1);setResponse(initialResponse(exercise));setCompare(false);}}>Coba lagi</button>}
  </div>;
}
interface Props { userId:string; presentation:JourneyPresentation; children:ReactNode; endpoint?:string }
/** Per-user/lesson/revision identity also invalidates React state on account switches. */
export default function LessonJourney(props:Props) { return <JourneyView key={`${props.userId}:${props.presentation.config.lessonSlug}:${props.presentation.config.revision}`} {...props}/>; }
function JourneyView({userId,presentation,children,endpoint="/api/lesson-journey"}:Props) {
  const {config,sections}=presentation;
  const [mode,setMode]=useState<"staged"|"full">("staged"),[index,setIndex]=useState(0),[hydrated,setHydrated]=useState(false);
  const [session,setSession]=useState<PublicJourneySession|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const flight=useRef(false),epoch=useRef(0),abort=useRef<AbortController|null>(null),heading=useRef<HTMLHeadingElement>(null);
  const storageKey=positionKey(userId,config.lessonSlug,config.revision);
  const perform=useCallback(async(operation:JourneyOperation,body:object)=>{
    if(flight.current)return;
    flight.current=true;const id=++epoch.current;const controller=new AbortController();abort.current=controller;setBusy(true);setError("");
    try {
      const res=await fetch(`${endpoint}/${operation}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:controller.signal,cache:"no-store"});
      const data=await res.json(); if(id!==epoch.current||controller.signal.aborted)return;
      if(!res.ok){if(data.code==="REVISION_MISMATCH"){try{sessionStorage.removeItem(storageKey);}catch{}}throw Error(typeof data.error==="string"?data.error:"Hasil belum tersimpan. Coba lagi.");}
      if(operation==="session")setSession(data as PublicJourneySession);
      else if(operation==="finish")setSession(s=>s?{...s,status:"finished",summary:data as JourneySummary}:s);
      else setSession(s=>s?{...s,results:[...s.results.filter(r=>r.activityId!==(data as ActivityResult).activityId),data as ActivityResult]}:s);
    } catch(e){if(id===epoch.current&&!controller.signal.aborted)setError(e instanceof Error&&e.message?e.message:"Koneksi terputus atau respons tidak diterima. Muat ulang sesi untuk memeriksa status.");}
    finally{if(id===epoch.current){flight.current=false;setBusy(false);}}
  },[endpoint,storageKey]);
  const start=useCallback(()=>perform("session",{lessonSlug:config.lessonSlug,revision:config.revision}),[perform,config.lessonSlug,config.revision]);
  // Hydrate browser-only navigation state after mounting; do not overwrite it with the SSR index.
  useEffect(()=>{let cancelled=false;queueMicrotask(()=>{if(cancelled)return;try{const value=JSON.parse(sessionStorage.getItem(storageKey)??"null");if(Number.isInteger(value)&&value>=0&&value<config.steps.length)setIndex(value);}catch{}setHydrated(true);});return()=>{cancelled=true;};},[storageKey,config.steps.length]);
  useEffect(()=>{if(hydrated)try{sessionStorage.setItem(storageKey,JSON.stringify(index));}catch{}},[hydrated,index,storageKey]);
  const cancel=useCallback(()=>{epoch.current++;abort.current?.abort();flight.current=false;},[]);
  useEffect(()=>cancel,[cancel]);
  useEffect(()=>{if(hydrated)heading.current?.focus();},[index,session?.results.length,error,hydrated]);
  const step=config.steps[index], exercise=step.kind==="activity"?session?.exercises.find(e=>e.id===step.activityId):undefined;
  const currentResult=exercise?session?.results.find(r=>r.activityId===exercise.id):undefined;
  const missing=config.steps.filter(s=>s.kind==="activity"&&!session?.results.some(r=>r.activityId===s.activityId));
  const goToPractice=()=>{const next=config.steps.findIndex((item,i)=>item.kind==="activity"&&i>index);setMode("staged");setIndex(next>=0?next:config.steps.findIndex(item=>item.kind==="activity"));};
  return <section className="space-y-5 my-6" aria-label="Pelajaran bertahap">
    <div className="flex flex-wrap gap-2" role="group" aria-label="Tampilan materi"><button type="button" disabled={!hydrated} aria-pressed={mode==="staged"} className={button} onClick={()=>setMode("staged")}>Tampilan bertahap</button><button type="button" disabled={!hydrated} aria-pressed={mode==="full"} className={button} onClick={()=>setMode("full")}>Baca lengkap</button></div>
    {mode==="full"?<>{children}<ReviewedLessonExamples slug={config.lessonSlug} onPractice={goToPractice}/></>:<div className="bg-card rounded-card border border-border p-4 sm:p-6 space-y-4" aria-busy={busy}>
      <p className="text-sm text-muted-foreground">Bagian {index+1} dari {config.steps.length}. Kamu dapat lanjut membaca meski jawaban belum tepat.</p>
      <h2 ref={heading} tabIndex={-1} className="font-serif text-2xl leading-tight">{step.kind==="intro"?step.title:step.kind==="activity"?step.title:"Baca dan pahami"}</h2>
      {!session&&<div className="flex flex-wrap items-center gap-3 rounded-control border border-border bg-background/60 p-3"><p role="status" className="flex-1 text-sm text-muted-foreground">{busy?"Memuat latihan…":"Latihan bertahap siap dimulai. Bacaan lengkap tetap tersedia."}</p><button type="button" disabled={busy||!hydrated} className={button.replace("bg-card","bg-brand-solid text-on-brand")} onClick={()=>void start()}>{busy?"Memuat…":"Mulai latihan"}</button></div>}
      {step.kind==="intro"&&<LessonMarkdown>{step.text}</LessonMarkdown>}
      {step.kind==="reading"&&<Reading markdown={sections.find(s=>s.anchor===step.anchor)?.markdown??""}/>}
      {step.kind==="reading"&&<ReviewedLessonExamples slug={config.lessonSlug} anchor={step.anchor} onPractice={goToPractice}/>}
      {step.kind==="activity"&&exercise&&session&&<Activity key={exercise.id} exercise={exercise} result={currentResult} busy={busy} onAnswer={response=>void perform("answer",{sessionId:session.sessionId,revision:session.revision,activityId:exercise.id,response})} onReveal={()=>void perform("reveal",{sessionId:session.sessionId,revision:session.revision,activityId:exercise.id})}/>}
      {error&&<div role="alert" className="space-y-3 border border-danger/40 rounded-control p-3"><p>{error}</p><button type="button" disabled={busy} className={button} onClick={()=>void start()}>Muat ulang sesi</button></div>}
      <div className="flex flex-wrap gap-3 pt-3"><button className={button} type="button" disabled={index===0} onClick={()=>setIndex(i=>i-1)}>Sebelumnya</button>{index<config.steps.length-1?<button className={button} type="button" onClick={()=>setIndex(i=>i+1)}>Lanjut membaca</button>:<button className={button} type="button" disabled={busy||!session||missing.length>0||session.status==="finished"} onClick={()=>session&&void perform("finish",{sessionId:session.sessionId,revision:session.revision})}>Lihat rangkuman sesi</button>}</div>
      {index===config.steps.length-1&&missing.length>0&&<div className="text-sm"><p>{missing.length} aktivitas belum dijawab atau dibuka penjelasannya. Kamu tetap dapat membaca semua materi.</p><button type="button" className={button+" mt-2"} onClick={()=>setIndex(config.steps.indexOf(missing[0]))}>Ke aktivitas yang belum selesai</button></div>}
      {session?.summary&&<div role="status" className="border border-brand/30 rounded-control p-4"><h3 className="font-semibold">Rangkuman sesi</h3><p>{session.summary.independent} dijawab mandiri; {session.summary.correct} tepat. {session.summary.assisted} dibuka penjelasannya.</p><p className="mt-2 text-sm">Latihan ini tidak mengubah CEFR, jadwal review, atau status selesai pelajaran. Tombol selesai pelajaran tetap terpisah.</p></div>}
    </div>}
  </section>;
}
