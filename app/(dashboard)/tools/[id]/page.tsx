"use client";
import { IconButton } from "@/components/ui/Tip";


import TryExampleButton from "@/components/ui/TryExampleButton";
import Swal from 'sweetalert2';
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, ArrowLeft, Play, Copy, Volume2, VolumeX, Download } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { TOOLS } from "@/lib/tools-config";
import GraphViewer from "@/components/GraphViewer";
import PronunciationLab from "@/components/PronunciationLab";

export default function ToolExecutionPage() {
  const { id } = useParams();
  const router = useRouter();
  const tool = TOOLS.find(t => t.id === id);

  const [text, setText] = useState("");
  const [choice, setChoice] = useState<{toolId:unknown;value:string}|null>(null);
  const configValue=choice && choice.toolId===id?choice.value:tool?.options?.[0]??"";
  const setConfigValue=(value:string)=>setChoice({toolId:id,value});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    };
  }, []);



  if (!tool) {
    return <div className="p-4 md:p-8 text-center text-danger">Tool not found</div>;
  }

  const handleExecute = async () => {
    if (!text.trim()) {
      Swal.fire({ title: "Perhatian", text: "Masukkan teks terlebih dahulu!", icon: "info", confirmButtonColor: "#2fa16b" });
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch("/api/tools/dynamic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toolId: tool.id, text, configValue }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setResult(data.result);
    } catch (caught) {
      const error = caught instanceof Error ? caught : new Error(typeof caught === "object" && caught !== null && "message" in caught ? String(caught.message) : "Terjadi kesalahan.");
      Swal.fire({ title: "Informasi", text: String(error.message), icon: "warning", confirmButtonColor: "#2fa16b" });
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (result) {
      navigator.clipboard.writeText(result);
      Swal.fire({ title: "Perhatian", text: "Teks disalin ke clipboard!", icon: "info", confirmButtonColor: "#2fa16b" });
    }
  };

  const handleTTS = () => {
    if (!result) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } else {
      // Remove markdown chars for better TTS reading
      const cleanText = result.replace(/[#*_`]/g, '');
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = "id-ID";
      utterance.onend = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
    }
  };

  const handleExportPDF = async () => {
    window.print();
  };

  return (
    <div className="p-4 sm:p-8 max-w-5xl mx-auto min-h-full animate-in fade-in slide-in-from-bottom-4 duration-500">
      <button onClick={() => router.push("/tools")} className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Kembali ke Toolkits
      </button>

      <div className="mb-10 border-b border-border pb-6">
        <h1 className="text-[28px] md:text-4xl leading-[1.15] font-serif font-medium text-foreground">{tool.title}</h1>
        <p className="text-muted-foreground mt-2 text-lg">{tool.description}</p>
      </div>

      {tool.id === "pronunciation-clinic" ? (
        <PronunciationLab />
      ) : (
        <div className="grid grid-cols-1 gap-8">
        <div className="bg-card border border-border rounded-card p-5 sm:p-8 relative overflow-hidden">
          
          {tool.type === "dropdown" && tool.options && (
            <div className="mb-6">
              <label className="block text-sm font-bold text-brand-ink uppercase tracking-wider mb-3">Pilih Mode Analisis / Target</label>
              <select 
                value={configValue}
                onChange={(e) => setConfigValue(e.target.value)}
                className="w-full bg-background border border-foreground/20 rounded-control p-4 text-foreground focus:ring-2 focus:ring-brand focus:border-transparent outline-none cursor-pointer "
              >
                {tool.options.map(opt => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
          )}

          <div className="mb-6">
            <div className="flex items-center justify-between gap-3 mb-3">
              <label className="block text-sm font-bold text-foreground uppercase tracking-wider">Input Text (English)</label>
              <TryExampleButton example={tool.example} onFill={setText} />
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste the target text here..."
              className="w-full h-48 bg-background border border-border rounded-card p-3 sm:p-4 text-foreground font-serif focus:ring-1 focus:ring-brand focus:border-brand focus:outline-none resize-none"
            ></textarea>
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleExecute}
              disabled={loading}
              className="px-4 md:px-8 py-4 bg-brand-solid text-on-brand font-bold rounded-control hover:shadow-[0_0_20px_rgba(62,207,142,0.4)] hover:-translate-y-0.5 transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
              Eksekusi {tool.title}
            </button>
          </div>
        </div>

        {result && (
          <div className="bg-card border border-border rounded-card p-5 sm:p-8 relative overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="flex items-center justify-between mb-6 border-b border-border pb-4">
              <h2 className="text-2xl font-serif font-medium text-brand-ink">Analysis Result</h2>
              <div className="flex items-center gap-2">
                <IconButton onClick={handleTTS} className="p-2 rounded-control bg-muted hover:bg-muted text-foreground transition-colors" tip="Dengarkan">
                  {isSpeaking ? <VolumeX className="w-4 h-4 text-brand-ink" /> : <Volume2 className="w-4 h-4" />}
                </IconButton>
                <IconButton onClick={handleCopy} className="p-2 rounded-control bg-muted hover:bg-muted text-foreground transition-colors" tip="Salin teks">
                  <Copy className="w-4 h-4" />
                </IconButton>
                <IconButton onClick={handleExportPDF} className="p-2 rounded-control bg-muted hover:bg-brand-tint text-foreground hover:text-brand-ink transition-colors" tip="Ekspor PDF">
                  <Download className="w-4 h-4" />
                </IconButton>
              </div>
            </div>
            
            <div id="result-content" className="prose dark:prose-invert prose-brand max-w-none prose-p:leading-relaxed prose-headings:font-serif p-4">
              <div className="mb-4 text-center pb-4 border-b border-border opacity-0 print:opacity-100 hidden print:block">
                <h1 className="text-[28px] md:text-4xl leading-[1.15] font-serif text-brand-ink">{tool.title}</h1>
                <p className="text-muted-foreground">Generated by Literary Language Lab</p>
              </div>
              {tool.id === "semantic-map" ? (
                <GraphViewer data={result} />
              ) : (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{result}</ReactMarkdown>
              )}
            </div>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
