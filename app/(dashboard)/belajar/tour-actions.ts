"use server";

import { createClient } from "@/utils/supabase/server";
import { mergeTourStatus, type TourStatus } from "@/lib/tour";

export type TourResult = { ok: true } | { ok: false; error: string };

/**
 * Simpan status tutorial ke profiles.preferences (per akun, K27) tanpa menghapus kunci preferensi lain.
 * Server Action bisa dipanggil langsung lewat POST, jadi pengguna dan masukan divalidasi ulang di sini.
 */
export async function saveTourStatus(status: TourStatus): Promise<TourResult> {
  if (status !== "done" && status !== "skipped") return { ok: false, error: "Status tidak valid." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Silakan masuk terlebih dahulu." };

  const current = await supabase.from("profiles").select("preferences").eq("id", user.id).maybeSingle();
  if (current.error) {
    // 42703 / PGRST204: kolom preferences belum ada; tur tetap jalan, hanya tidak tersimpan di akun
    return { ok: false, error: "Status tutorial belum bisa disimpan di akunmu." };
  }
  const { error } = await supabase.from("profiles").update({ preferences: mergeTourStatus(current.data?.preferences, status) }).eq("id", user.id);
  if (error) return { ok: false, error: "Gagal menyimpan status tutorial." };
  return { ok: true };
}
