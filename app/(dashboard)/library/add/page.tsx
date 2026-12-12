"use client";

import { useState } from "react";
import { addText } from "../actions";
import SubmitButton from "@/components/ui/SubmitButton";
import { Sparkles, PenTool, Loader2 } from "lucide-react";
import Swal from "sweetalert2";

export default function AddTextPage() {
  const [mode, setMode] = useState<"manual" | "ai">("ai");
  const [generating, setGenerating] = useState(false);
  
  // Form states
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [content, setContent] = useState("");
  const [difficulty, setDifficulty] = useState("3");
  const [era, setEra] = useState("");
  const [genre, setGenre] = useState("");
  const [prompt, setPrompt] = useState("");

  const handleGenerate = async () => {
    if (!prompt) return;
    setGenerating(true);
    try {
      const res = await fetch("/api/generate-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || "Generation failed");
      
      setTitle(data.title);
      setAuthor(data.author);
      setContent(data.content);
      setDifficulty(data.difficulty.toString());
      
      Swal.fire({
        title: "Magic Complete!",
        text: "Karya sastra berhasil dibuat. Silakan tinjau dan simpan.",
        icon: "success",
        background: "#1c1c1c",
        color: "#ededed",
        confirmButtonColor: "#3ecf8e",
      });
    } catch (caught) {
      const error = caught instanceof Error ? caught : new Error(typeof caught === "object" && caught !== null && "message" in caught ? String(caught.message) : "Terjadi kesalahan.");
      Swal.fire({
        title: "Gagal membuat teks",
        text: error.message,
        icon: "error",
        background: "#1c1c1c",
        color: "#ededed",
      });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-10">
        <h1 className="text-[28px] md:text-4xl leading-[1.15] font-serif font-medium text-foreground">Tambah Teks Baru</h1>
        <p className="text-muted-foreground mt-2">Tambahkan teks sastra ke Library, baik dengan menulis sendiri atau meminta bantuan AI.</p>
      </div>

      <div className="bg-card border border-foreground/20 rounded-card overflow-hidden mb-10 relative">
        <div className="flex border-b border-foreground/20">
          <button 
            onClick={() => setMode("ai")}
            className={`flex-1 py-4 px-6 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${mode === "ai" ? "bg-brand-tint text-brand-ink border-b-2 border-brand" : "text-muted-foreground hover:bg-foreground/5"}`}
          >
            <Sparkles className="w-4 h-4" /> AI Generator
          </button>
          <button 
            onClick={() => setMode("manual")}
            className={`flex-1 py-4 px-6 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${mode === "manual" ? "bg-muted text-brand-ink border-b-2 border-border" : "text-muted-foreground hover:bg-foreground/5"}`}
          >
            <PenTool className="w-4 h-4" /> Manual Entry
          </button>
        </div>

        <div className="p-4 md:p-8">
          {mode === "ai" && (
            <div className="mb-10 bg-brand-tint border border-brand/20 rounded-control p-6">
              <label className="block text-sm font-medium text-brand-ink mb-2">Prompt (Ide Cerita)</label>
              <div className="flex flex-col md:flex-row gap-4">
                <input 
                  type="text" 
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Contoh: Sebuah puisi gelap tentang kastil tua di Skotlandia bergaya Edgar Allan Poe..."
                  className="flex-1 rounded-control border border-foreground/20 bg-background px-4 py-3 text-foreground focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
                />
                <button 
                  onClick={handleGenerate}
                  disabled={generating || !prompt}
                  className="px-6 py-3 rounded-control bg-brand-solid text-on-brand font-bold hover:bg-brand-hover disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-all"
                >
                  {generating ? <><Loader2 className="w-4 h-4 animate-spin"/> Membuat...</> : <><Sparkles className="w-4 h-4"/> Buat dengan AI</>}
                </button>
              </div>
            </div>
          )}

          <form action={addText} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Judul</label>
                <input 
                  name="title"
                  type="text" 
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-control border border-foreground/20 bg-background px-4 py-3 text-foreground focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Penulis</label>
                <input 
                  name="author"
                  type="text" 
                  required
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="w-full rounded-control border border-foreground/20 bg-background px-4 py-3 text-foreground focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Era Kesusastraan (Opsional)</label>
                <select
                  name="era"
                  value={era}
                  onChange={(e) => setEra(e.target.value)}
                  className="w-full rounded-control border border-foreground/20 bg-background px-4 py-3 text-foreground focus:border-brand focus:outline-none"
                >
                  <option value="">Pilih Era...</option>
                  <option value="Classical">Classical</option>
                  <option value="Medieval">Medieval</option>
                  <option value="Renaissance">Renaissance</option>
                  <option value="Victorian">Victorian</option>
                  <option value="Romantic">Romantic</option>
                  <option value="Modern">Modern</option>
                  <option value="Contemporary">Contemporary</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Genre Sastra (Opsional)</label>
                <select
                  name="genre"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="w-full rounded-control border border-foreground/20 bg-background px-4 py-3 text-foreground focus:border-brand focus:outline-none"
                >
                  <option value="">Pilih Genre...</option>
                  <option value="Novel">Novel</option>
                  <option value="Poetry">Poetry</option>
                  <option value="Drama">Drama</option>
                  <option value="Essay">Essay</option>
                  <option value="Short Story">Short Story</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2 flex justify-between">
                <span>Tingkat Kesulitan Kosakata</span>
                <span className="text-brand-ink">Level {difficulty}</span>
              </label>
              <input 
                name="difficulty"
                type="range" 
                min="1" max="5"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full accent-brand"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>1 (Mudah)</span>
                <span>5 (Sangat Sulit)</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">Isi Teks / Cerita</label>
              <textarea 
                name="content"
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={12}
                className="w-full rounded-control border border-foreground/20 bg-background px-4 py-3 text-foreground font-serif leading-relaxed focus:border-brand focus:outline-none resize-y"
              ></textarea>
            </div>

            <div className="pt-6 border-t border-foreground/20 flex justify-end">
              <SubmitButton className="px-4 md:px-8 py-4 rounded-control bg-brand-solid hover:bg-brand-hover text-on-brand font-bold transition-all duration-300">
                Simpan ke Library
              </SubmitButton>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
