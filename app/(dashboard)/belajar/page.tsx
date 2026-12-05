import { redirect } from "next/navigation";

// Sementara (fase A1): Peta Belajar menyusul di fase A3; sampai itu tombol Belajar membuka Ruang I.
export default function BelajarPage() {
  redirect("/ruang/belajar-dasar");
}
