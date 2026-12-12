"use client";
import { useSyncExternalStore } from "react";
const subscribe=()=>()=>{};
const client=()=>true;
const server=()=>false;
/** Snapshot hidrasi konsisten tanpa effect yang menyalin state. */
export function useHydrated(){return useSyncExternalStore(subscribe,client,server);}
