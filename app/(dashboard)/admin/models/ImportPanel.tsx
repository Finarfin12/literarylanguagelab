"use client";

// Panel "Ambil dari provider": daftar model dari GET {base_url}/models dengan kemampuan + harga yang ditebak otomatis,
// bisa dicari/disaring/dicentang, lalu diimpor. Dipakai di tab Provider AI (setelah simpan) dan tab Model.

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { Loader2, CheckCircle2 } from "lucide-react";
import { fetchProviderCatalog, importCatalogModels, type CatalogEntryView } from "../ai-actions";
import { buttonClass, inputClass } from "../_lib/ui";

const FILTERS: { key: string; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "text", label: "Teks" },
  { key: "vision", label: "Vision" },
  { key: "tools", label: "Tool use" },
  { key: "stt", label: "Suara → teks" },
  { key: "tts", label: "Teks → suara" },
  { key: "embedding", label: "Embedding" },
];

export default function ImportPanel({ providerId, providerName, onDone }: { providerId: string; providerName: string; onDone: () => void }) {
  const [loading, setLoading] = useState(true);
  const [models, setModels] = useState<CatalogEntryView[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState("");
  const [cap, setCap] = useState("all");
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    fetchProviderCatalog(providerId).then((res) => {
      if (cancelled) return;
      setLoading(false);
      if (!res.ok) setFailure(res.error);
      else setModels(res.data?.models ?? []);
    });
    return () => {
      cancelled = true;
    };
  }, [providerId]);

  const fresh = useMemo(() => models.filter((m) => !m.registered), [models]);
  const shown = useMemo(
    () => fresh.filter((m) => m.id.toLowerCase().includes(filter.toLowerCase()) && (cap === "all" || m.capabilities.includes(cap as never))),
    [fresh, filter, cap]
  );

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };
  const selectShown = () => setSelected(new Set([...selected, ...shown.filter((m) => m.selectable).map((m) => m.id)]));

  const save = async () => {
    setSaving(true);
    const res = await importCatalogModels(providerId, [...selected]);
    setSaving(false);
    if (!res.ok) {
      Swal.fire("Gagal", res.error, "error");
      return;
    }
    Swal.fire({ icon: "success", title: `${res.data} model ditambahkan`, text: "Kemampuan dan harga terisi otomatis; ubah lewat tombol edit bila tebakan keliru.", timer: 2600, showConfirmButton: false });
    onDone();
    router.refresh();
  };

  return (
    <div className="p-4 border-t border-border space-y-3" aria-label={`Ambil model dari ${providerName}`}>
      {loading ? (
        <p className="text-sm text-muted-foreground flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Menguji koneksi dan mengambil daftar model dari {providerName}...
        </p>
      ) : failure ? (
        <p className="text-sm text-danger" role="alert">
          Gagal mengambil model: {failure}. Provider tetap tersimpan; periksa API key/URL lalu coba lagi, atau tambah model manual di tab Model.
        </p>
      ) : (
        <>
          <p className="text-sm text-foreground flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-brand-ink" /> Koneksi berhasil: {models.length} model tersedia, {fresh.length} belum terdaftar.
          </p>
          {fresh.length > 0 && (
            <>
              <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Cari model..." className={inputClass} aria-label="Cari model" />
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Saring menurut kemampuan">
                {FILTERS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setCap(f.key)}
                    aria-pressed={cap === f.key}
                    className={`min-h-[44px] px-3 rounded-control text-xs font-bold border ${cap === f.key ? "bg-brand-solid text-on-brand border-transparent" : "bg-muted text-foreground border-border"}`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="max-h-72 overflow-y-auto border border-border rounded-control divide-y divide-border">
                {shown.map((m) => (
                  <label key={m.id} className="flex items-start gap-3 px-3 py-2 min-h-[44px] text-sm cursor-pointer hover:bg-muted/40">
                    <input type="checkbox" checked={selected.has(m.id)} onChange={() => toggle(m.id)} disabled={!m.selectable} className="w-4 h-4 mt-1 accent-brand" />
                    <span className="min-w-0 flex-1">
                      <span className="break-all block">{m.id}</span>
                      <span className="flex flex-wrap gap-1 mt-1">
                        {m.capabilities.map((c) => (
                          <span key={c} className="text-xs font-medium px-1.5 py-0.5 rounded bg-brand-tint text-brand-ink">
                            {c}
                          </span>
                        ))}
                        {!m.selectable && <span className="text-[10px] text-muted-foreground">tidak bisa dipakai fitur teks</span>}
                        {m.priceIn !== null && (
                          <span className="text-[10px] text-muted-foreground">
                            ${m.priceIn}/${m.priceOut ?? 0} per 1M
                          </span>
                        )}
                        <span className="text-[10px] text-muted-foreground">{m.basis === "metadata" ? "dari provider" : "tebakan nama"}</span>
                      </span>
                    </span>
                  </label>
                ))}
                {shown.length === 0 && <p className="px-3 py-3 text-sm text-muted-foreground">Tidak ada model yang cocok dengan saringan.</p>}
              </div>
            </>
          )}
        </>
      )}
      <div className="flex gap-2 justify-end flex-wrap">
        {!loading && !failure && shown.length > 0 && (
          <button type="button" onClick={selectShown} className={`${buttonClass} bg-muted text-foreground hover:bg-muted/80`}>
            Pilih semua yang tampil
          </button>
        )}
        <button type="button" onClick={onDone} className={`${buttonClass} bg-muted text-foreground hover:bg-muted/80`}>
          Tutup
        </button>
        {fresh.length > 0 && (
          <button onClick={save} disabled={saving || selected.size === 0} className={`${buttonClass} bg-brand-solid text-on-brand`}>
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} Tambahkan {selected.size || ""}
          </button>
        )}
      </div>
    </div>
  );
}
