import Link from "next/link";
import BrandIcon from "@/components/BrandIcon";
import { BookOpen, Sparkles, BrainCircuit, Globe2, BookMarked, ArrowRight, Repeat2, MessageCircle, PenLine, Languages } from "lucide-react";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-background selection:bg-muted selection:text-foreground relative overflow-hidden">

      {/* Navigation (Optional minimalist header) */}
      <nav className="relative z-10 max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BrandIcon size={32} />
          <span className="font-serif font-medium text-xl tracking-tight text-foreground">Literary Lab</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/login" className="inline-flex items-center min-h-[44px] px-2 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors">Masuk</Link>
          <Link href="/register" className="inline-flex items-center min-h-[44px] text-sm font-bold bg-brand-solid text-on-brand px-5 rounded-full hover:bg-brand-hover transition-colors">Daftar</Link>
        </div>
      </nav>

      <main className="relative z-10 max-w-7xl mx-auto px-6 pt-20 pb-32">
        {/* HERO SECTION */}
        <div className="text-center max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-1000 mb-32">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-muted border border-border text-foreground font-semibold text-sm mb-4 ">
            <Sparkles className="w-4 h-4" />
            <span>Cara Baru Menikmati Sastra Dunia</span>
          </div>
          
          <h1 className="text-[34px] sm:text-5xl md:text-7xl font-serif font-medium text-foreground tracking-tight leading-[1.1]">
            Kuasai Bahasa Melalui <span className="text-brand-ink italic">Karya Abadi.</span>
          </h1>
          
          <p className="text-lg md:text-2xl text-muted-foreground font-serif italic max-w-2xl mx-auto leading-relaxed">
            Pustaka raksasa, mesin penerjemah pintar, dan alat analisis sastra terdalam—semuanya dirancang untuk mengubah Anda menjadi seorang polyglot.
          </p>
          
          <div className="pt-8 flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link 
              href="/register"
              className="group relative px-4 md:px-8 py-4 bg-brand-solid text-on-brand font-bold text-lg rounded-full overflow-hidden transition-all"
            >
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
              <span className="relative flex items-center gap-2">
                Mulai Petualangan <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          </div>
        </div>

        {/* 3 LANGKAH */}
        <section className="mb-32" aria-labelledby="cara-kerja">
          <div className="text-center mb-12">
            <h2 id="cara-kerja" className="text-3xl font-medium font-serif mb-4">Cara belajarnya sederhana</h2>
            <p className="text-muted-foreground">Tiga langkah yang kamu ulang setiap hari.</p>
          </div>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: BookOpen, title: "1. Baca", text: "Pilih teks yang sesuai levelmu. Ketuk kata yang belum kamu kenal untuk melihat artinya." },
              { icon: BookMarked, title: "2. Simpan kata", text: "Kata yang kamu ketuk tersimpan bersama kalimat asalnya, jadi kamu ingat konteksnya." },
              { icon: Repeat2, title: "3. Ulangi", text: "Aplikasi mengingatkan kata itu tepat sebelum kamu lupa, beberapa menit sehari." },
            ].map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded-card bg-card border border-border p-6 ">
                <div className="w-12 h-12 bg-muted rounded-card flex items-center justify-center mb-4 border border-border">
                  <Icon className="w-6 h-6 text-foreground" />
                </div>
                <h3 className="text-xl font-medium font-serif mb-2">{title}</h3>
                <p className="text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* 3 JALUR TUJUAN */}
        <section className="mb-32" aria-labelledby="pilih-jalur">
          <div className="text-center mb-12">
            <h2 id="pilih-jalur" className="text-3xl font-medium font-serif mb-4">Mau belajar untuk apa?</h2>
            <p className="text-muted-foreground">Pilih tujuanmu saat mendaftar. Berandamu akan menyesuaikan.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: MessageCircle, title: "Bahasa Inggris sehari-hari", text: "Bacaan berjenjang, kosakata inti, dan latihan grammar dari dasar." },
              { icon: PenLine, title: "Memahami karya sastra", text: "Baca karya klasik, lalu bedah majas, nada, dan sudut pandangnya." },
              { icon: Languages, title: "Latihan menerjemahkan", text: "Terjemahkan, bandingkan, dan dapatkan penilaian atas hasilmu." },
            ].map(({ icon: Icon, title, text }) => (
              <Link
                key={title}
                href="/register"
                className="group rounded-card bg-card border border-border p-6 hover:border-border transition-all min-h-[44px]"
              >
                <Icon className="w-7 h-7 text-foreground mb-4" />
                <h3 className="text-xl font-medium font-serif mb-2">{title}</h3>
                <p className="text-muted-foreground mb-4">{text}</p>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-foreground ">
                  Mulai dari sini <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* BENTO GRID SHOWCASE */}
        <div className="animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-300">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-medium font-serif mb-4">Fitur Kelas Dunia di Ujung Jari Anda</h2>
            <p className="text-muted-foreground">Eksplorasi ribuan buku, terjemahkan, dan pahami maknanya.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[300px]">
            {/* Feature 1: Gutenberg (Span 2 cols on Desktop) */}
            <div className="md:col-span-2 relative overflow-hidden rounded-card bg-card border border-border transition-all group">
              <div className="absolute top-0 right-0 p-4 md:p-8 opacity-10 group-hover:opacity-20 transition-all duration-500">
                <Globe2 className="w-48 h-48 text-brand-ink" />
              </div>
              <div className="relative h-full p-4 md:p-8 flex flex-col justify-end">
                <div className="w-14 h-14 bg-muted rounded-card flex items-center justify-center mb-6 border border-border">
                  <Globe2 className="w-7 h-7 text-brand-ink" />
                </div>
                <h3 className="text-2xl font-medium font-serif mb-2">Gutenberg Explorer</h3>
                <p className="text-muted-foreground max-w-sm">
                  Akses langsung dan baca lebih dari 70.000 mahakarya sastra klasik dari seluruh dunia secara gratis dan legal.
                </p>
              </div>
            </div>

            {/* Feature 2: LingoWise AI */}
            <div className="relative overflow-hidden rounded-card bg-card border border-border transition-all group">
              <div className="absolute -top-10 -right-10 p-4 md:p-8 opacity-10 group-hover:opacity-20 group-hover:rotate-12 transition-all duration-500">
                <BrainCircuit className="w-40 h-40 text-brand-ink" />
              </div>
              <div className="relative h-full p-4 md:p-8 flex flex-col justify-end">
                <div className="w-14 h-14 bg-brand-tint rounded-card flex items-center justify-center mb-6 border border-brand/30">
                  <BrainCircuit className="w-7 h-7 text-brand-ink" />
                </div>
                <h3 className="text-2xl font-medium font-serif mb-2">Tanya Kala</h3>
                <p className="text-muted-foreground">
                  Asisten AI cerdas untuk membedah gaya bahasa, kiasan, dan tata bahasa paling rumit.
                </p>
              </div>
            </div>

            {/* Feature 3: Lexicon Bank */}
            <div className="relative overflow-hidden rounded-card bg-card border border-border transition-all group">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 p-4 md:p-8 opacity-5 group-hover:opacity-10 transition-all duration-700">
                <BookMarked className="w-56 h-56 text-foreground" />
              </div>
              <div className="relative h-full p-4 md:p-8 flex flex-col justify-end items-center text-center">
                <div className="w-14 h-14 bg-muted rounded-card flex items-center justify-center mb-6 border border-border">
                  <BookMarked className="w-7 h-7 text-foreground" />
                </div>
                <h3 className="text-2xl font-medium font-serif mb-2">Lexicon & Spaced Repetition</h3>
                <p className="text-muted-foreground">
                  Simpan kosakata sulit dan pelajari ulang menggunakan sistem flashcard pintar yang terbukti secara ilmiah.
                </p>
              </div>
            </div>

            {/* Feature 4: Translation Memory (Span 2 cols on Desktop) */}
            <div className="md:col-span-2 relative overflow-hidden rounded-card bg-muted border border-border transition-all group">
              <div className="relative h-full p-4 md:p-8 flex flex-col justify-end">
                <div className="w-14 h-14 bg-muted rounded-card flex items-center justify-center mb-6 border border-border text-foreground font-bold text-xl">
                  A-Z
                </div>
                <h3 className="text-2xl font-medium font-serif mb-2">Translation Workshop</h3>
                <p className="text-muted-foreground max-w-sm">
                  Latih kemampuan Anda menerjemahkan karya klasik dan dapatkan penilaian komprehensif langsung dari sang AI ahli bahasa.
                </p>
              </div>
            </div>

          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-border bg-card/50">
        <div className="max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2 opacity-50">
            <BrandIcon size={24} />
            <span className="font-serif font-medium">Literary Lab</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Literary Language Lab. Dibuat dengan dedikasi untuk keindahan bahasa.
          </p>
        </div>
      </footer>
    </div>
  );
}
