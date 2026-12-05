// Halaman baca (pembaca buku/teks) tidak memakai latar kertas bertitik (D1): area baca tanpa dekorasi.
export function isReaderPath(pathname: string): boolean {
  const p = pathname.split("?")[0];
  return p === "/preview" || p.startsWith("/preview/") || p.startsWith("/read/") || /^\/gutenberg\/[^/]+/.test(p);
}
