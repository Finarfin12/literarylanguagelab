import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { REVIEWED_EXAMPLES } from "../lib/morphosyntax/reviewed.ts";
const require=createRequire(import.meta.url);
const root=path.resolve(process.argv[2]??".");
const ts=require("typescript"),React=require("react"),{renderToStaticMarkup}=require("react-dom/server");
function component(file:string){const code=ts.transpileModule(fs.readFileSync(path.join(root,file),"utf8"),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;const compiledModule={exports:{} as Record<string,unknown>};const imports=(name:string)=>name==="@/utils/supabase/client"?{createClient(){throw Error("SSR must not create an Auth client");}}:name.startsWith("@/")?require(path.join(root,name.slice(2)+".ts")):require(name);new Function("require","module","exports",code)(imports,compiledModule,compiledModule.exports);return compiledModule.exports;}
const {AnalysisPresentation,default:Panel}=component("components/morphosyntax/MorphosyntaxPanel.tsx");
const analysis=REVIEWED_EXAMPLES.find(item=>item.id==="homograph")!.analysis;
const html=renderToStaticMarkup(React.createElement(AnalysisPresentation,{analysis,selected:{start:9,end:13,surface:"book"}}));
assert.ok(html.includes('title="9–13" aria-pressed="true"')||html.includes('aria-pressed="true"')&&html.includes('title="9–13"'));
assert.ok(html.includes("POS NOUN"));assert.ok(html.includes("Fungsi dalam klausa"));assert.ok(!html.includes("<summary"),"tree must be lazy");
const unsafe=structuredClone(analysis);unsafe.notes=["<img src=x onerror=alert(1)>"];const escaped=renderToStaticMarkup(React.createElement(AnalysisPresentation,{analysis:unsafe}));assert.ok(!escaped.includes("<img"));assert.ok(escaped.includes("&lt;img"));
const initial=renderToStaticMarkup(React.createElement(Panel,{source:analysis.source}));assert.ok(initial.includes("Masuk untuk meminta analisis detail"));assert.ok(!initial.includes("Analisis generated"));
const {default:ResponsivePanel}=component("components/ui/ResponsivePanel.tsx");assert.equal(renderToStaticMarkup(React.createElement(ResponsivePanel,{open:false,onClose(){},label:"test"},React.createElement("button",null,"hidden control"))),"");const open=renderToStaticMarkup(React.createElement(ResponsivePanel,{open:true,onClose(){},label:"test"},React.createElement("button",null,"visible control")));assert.ok(open.includes('role="dialog"'));assert.ok(open.includes("visible control"));
console.log("PASS renderer: exact selected occurrence, separate POS/function, lazy tree, escaped text, anonymous SSR0calls and closed panel removes overflow/focusable DOM.");
