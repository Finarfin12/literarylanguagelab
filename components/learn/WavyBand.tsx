/**
 * Pita latar bertepi gelombang (D2): hijau muda (--band) di bagian atas halaman, dengan tepi bawah bergelombang dari SVG.
 * Hiasan murni (aria-hidden); isi halaman ditaruh di atasnya (children). Warna mengikuti token sehingga terang dan gelap setara.
 */
export default function WavyBand({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <div className="absolute inset-x-0 top-0 h-[300px] md:h-[280px] -z-0 pointer-events-none" aria-hidden="true">
        <div className="h-[232px] md:h-[212px]" style={{ background: "var(--band)" }} />
        <svg viewBox="0 0 1200 70" preserveAspectRatio="none" className="block w-full h-[68px]" focusable="false">
          <path d="M0 0H1200V18C1020 66 860 66 640 30C440 -2 240 6 0 52Z" fill="var(--band)" />
        </svg>
      </div>
      <div className="relative">{children}</div>
    </div>
  );
}
