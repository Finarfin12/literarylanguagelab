import AnimatedPage from "@/components/AnimatedPage";
import PageTitle from "@/components/PageTitle";
import Kala from "@/components/illustrations/Kala";
import KataTabs from "@/components/kata/KataTabs";
import TextLibrary from "@/components/library/TextLibrary";

export const dynamic = "force-dynamic";
export const metadata = { title: "Teks · Kata · Literary Language Lab" };

/** Tab Teks di Kata (S3): Library teks lengkap, Buat & Tambah Teks, dan OCR Lens. */
export default function KataTeksPage({ searchParams }: { searchParams: Promise<{ q?: string; level?: string }> }) {
  return (
    <AnimatedPage>
      <div className="mx-auto w-full max-w-[1040px] px-4 md:px-6 pt-6 pb-24 lg:pb-12">
        <PageTitle title="Kata" kala={<Kala pose="membaca" size={88} />}>Teks berjenjang A1 sampai C2 untuk membaca dan menemukan kata baru.</PageTitle>
        <KataTabs active="teks" />
        <TextLibrary searchParams={searchParams} basePath="/kata/teks" />
      </div>
    </AnimatedPage>
  );
}
