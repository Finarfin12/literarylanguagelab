// Bentuk API browser eksperimental yang belum termasuk lib.dom TypeScript.
export interface BrowserRecognition {
  lang:string;continuous:boolean;interimResults:boolean;
  onresult:((event:{results:{[index:number]:{[index:number]:{transcript:string};isFinal:boolean};length:number};resultIndex:number})=>void)|null;
  onerror:((event:{error:string})=>void)|null;onend:(()=>void)|null;
  start():void;stop():void;abort():void;
}
interface SpeechWindow extends Window { SpeechRecognition?:new()=>BrowserRecognition;webkitSpeechRecognition?:new()=>BrowserRecognition;webkitAudioContext?:typeof AudioContext; }
export const browserSpeech=(target:Window)=>target as SpeechWindow;
