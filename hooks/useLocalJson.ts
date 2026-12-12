"use client";
import { useCallback, useMemo, useSyncExternalStore, type SetStateAction } from "react";
const blockedStorage=new Map<string,string>();
const eventName="lll-local-json";
/** Penyimpanan browser adalah external store, termasuk hidrasi dan pembaruan antartab. */
export function useLocalJson<T>(key:string,fallback:T):[T,(next:SetStateAction<T>)=>void] {
  const initial=JSON.stringify(fallback);
  const read=useCallback(()=>{
    try{return window.localStorage.getItem(key)??initial;}catch{return blockedStorage.get(key)??initial;}
  },[key,initial]);
  const subscribe=useCallback((notify:()=>void)=>{
    window.addEventListener("storage",notify);window.addEventListener(eventName,notify);
    return ()=>{window.removeEventListener("storage",notify);window.removeEventListener(eventName,notify);};
  },[]);
  const raw=useSyncExternalStore(subscribe,read,()=>initial);
  const value=useMemo<T>(()=>{try{return JSON.parse(raw);}catch{return JSON.parse(initial);}},[raw,initial]);
  const setValue=(next:SetStateAction<T>)=>{
    let current:T;try{current=JSON.parse(read());}catch{current=JSON.parse(initial);}
    const encoded=JSON.stringify(typeof next==="function"?(next as (value:T)=>T)(current):next);
    try{window.localStorage.setItem(key,encoded);}catch{blockedStorage.set(key,encoded);}
    window.dispatchEvent(new Event(eventName));
  };
  return [value,setValue];
}
