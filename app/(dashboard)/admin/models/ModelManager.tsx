"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { Plus, Pencil, Trash2, Loader2, DownloadCloud, RefreshCw, Power } from "lucide-react";
import { deleteModel, previewProviderSync, saveModel, setModelActive, syncProviderModels } from "../ai-actions";
import ImportPanel from "./ImportPanel";
import { buttonClass, inputClass } from "../_lib/ui";

export interface ProviderOption {
  id: string;
  name: string;
}

export interface ModelView {
  id: string;
  providerId: string;
  modelId: string;
  label: string | null;
  capabilities: string[];
  defaultTemperature: number | null;
  defaultMaxTokens: number | null;
  isActive: boolean;
  priceIn: number | null;
  priceOut: number | null;
}

const CAPABILITIES = [
  { key: "text", label: "Teks" },
  { key: "vision", label: "Vision (gambar)" },
  { key: "tools", label: "Tool use" },
  { key: "stt", label: "Speech-to-text" },
  { key: "tts", label: "Text-to-speech" },
  { key: "embedding", label: "Embedding" },
];

function ModelForm({ providerId, model, pricingReady, onDone }: { providerId: string; model?: ModelView; pricingReady: boolean; onDone: () => void }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const submit = (formData: FormData) => {
    startTransition(async () => {
      const res = await saveModel(formData);
      if (!res.ok) {
        Swal.fire("Gagal", res.error, "error");
        return;
      }
      onDone();
      router.refresh();
    });
  };

  return (
    <form action={submit} className="space-y-3">
      {model && <input type="hidden" name="id" value={model.id} />}
      <input type="hidden" name="provider_id" value={providerId} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <label className="space-y-1 block">
          <span className="text-sm font-medium">ID model</span>
          <input name="model_id" required defaultValue={model?.modelId} placeholder="meta-llama/llama-4-scout" className={inputClass} />
        </label>
        <label className="space-y-1 block">
          <span className="text-sm font-medium">Label (opsional)</span>
          <input name="label" defaultValue={model?.label ?? ""} placeholder="Llama 4 Scout" className={inputClass} />
        </label>
        <label className="space-y-1 block">
          <span className="text-sm font-medium">Temperature default</span>
          <input name="default_temperature" type="number" step="0.1" min="0" max="2" defaultValue={model?.defaultTemperature ?? 0.7} className={inputClass} />
        </label>
        <label className="space-y-1 block">
          <span className="text-sm font-medium">Max tokens default</span>
          <input name="default_max_tokens" type="number" min="1" defaultValue={model?.defaultMaxTokens ?? 1500} className={inputClass} />
        </label>
        {pricingReady && (
          <>
            <label className="space-y-1 block">
              <span className="text-sm font-medium">Harga input (USD / 1 juta token)</span>
              <input name="price_in" type="number" step="0.0001" min="0" defaultValue={model?.priceIn ?? ""} placeholder="opsional" className={inputClass} />
            </label>
            <label className="space-y-1 block">
              <span className="text-sm font-medium">Harga output (USD / 1 juta token)</span>
              <input name="price_out" type="number" step="0.0001" min="0" defaultValue={model?.priceOut ?? ""} placeholder="opsional" className={inputClass} />
            </label>
          </>
        )}
      </div>
      <fieldset>
        <legend className="text-sm font-medium mb-1">Kemampuan</legend>
        <div className="flex flex-wrap gap-x-5">
          {CAPABILITIES.map((c) => (
            <label key={c.key} className="flex items-center gap-2 text-sm min-h-[44px]">
              <input
                type="checkbox"
                name="capabilities"
                value={c.key}
                defaultChecked={model ? model.capabilities.includes(c.key) : c.key === "text"}
                className="w-4 h-4 accent-brand"
              />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-center gap-2 text-sm min-h-[44px]">
        <input type="checkbox" name="is_active" defaultChecked={model?.isActive ?? true} className="w-4 h-4 accent-brand" />
        Aktif
      </label>
      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onDone} className={`${buttonClass} bg-muted text-foreground hover:bg-muted/80`}>
          Batal
        </button>
        <button type="submit" disabled={pending} className={`${buttonClass} bg-brand-solid text-on-brand`}>
          {pending && <Loader2 className="w-4 h-4 animate-spin" />} Simpan
        </button>
      </div>
    </form>
  );
}

function ModelRow({ model, pricingReady }: { model: ModelView; pricingReady: boolean }) {
  const [editing, setEditing] = useState(false);
  const router = useRouter();

  const remove = async () => {
    const confirm = await Swal.fire({
      title: "Hapus model?",
      text: `Fitur yang memakai "${model.modelId}" akan kembali ke model bawaan.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      confirmButtonText: "Ya, hapus",
      cancelButtonText: "Batal",
    });
    if (!confirm.isConfirmed) return;
    const res = await deleteModel(model.id);
    if (!res.ok) Swal.fire("Gagal", res.error, "error");
    else router.refresh();
  };

  const toggleActive = async () => {
    const res = await setModelActive(model.id, !model.isActive);
    if (!res.ok) Swal.fire("Gagal", res.error, "error");
    else router.refresh();
  };

  if (editing) {
    return (
      <div className="p-4 border-t border-border">
        <ModelForm providerId={model.providerId} model={model} pricingReady={pricingReady} onDone={() => setEditing(false)} />
      </div>
    );
  }

  return (
    <div className="p-4 border-t border-border flex flex-col sm:flex-row sm:items-center gap-3">
      <div className="flex-1 min-w-0">
        <p className="font-bold text-foreground break-all">
          {model.label || model.modelId}
          {!model.isActive && <span className="ml-2 text-[10px] uppercase tracking-wider text-muted-foreground">Nonaktif</span>}
        </p>
        {model.label && <p className="text-xs text-muted-foreground break-all">{model.modelId}</p>}
        <div className="flex flex-wrap gap-1.5 mt-2">
          {model.capabilities.map((c) => (
            <span key={c} className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-brand-tint text-brand-ink">
              {c}
            </span>
          ))}
          <span className="text-[10px] text-muted-foreground px-1 py-0.5">
            temp {model.defaultTemperature ?? "-"} · max {model.defaultMaxTokens ?? "-"}
            {model.priceIn !== null && ` · $${model.priceIn}/$${model.priceOut ?? 0} per 1M`}
          </span>
        </div>
      </div>
      <div className="flex gap-2">
        <button
          onClick={toggleActive}
          className={`${buttonClass} bg-muted hover:bg-muted/80 text-foreground`}
          aria-label={model.isActive ? "Nonaktifkan model" : "Aktifkan model"}
          aria-pressed={model.isActive}
          title={model.isActive ? "Nonaktifkan" : "Aktifkan"}
        >
          <Power className={`w-4 h-4 ${model.isActive ? "text-brand-ink" : "text-muted-foreground"}`} />
        </button>
        <button onClick={() => setEditing(true)} className={`${buttonClass} bg-muted hover:bg-muted/80 text-foreground`} aria-label="Edit">
          <Pencil className="w-4 h-4" />
        </button>
        <button onClick={remove} className={`${buttonClass} bg-danger-tint text-danger hover:bg-danger-tint`} aria-label="Hapus">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function ProviderSection({ provider, models, pricingReady, autoImport }: { provider: ProviderOption; models: ModelView[]; pricingReady: boolean; autoImport: boolean }) {
  const [mode, setMode] = useState<"idle" | "add" | "import">(autoImport ? "import" : "idle");
  const [syncing, setSyncing] = useState(false);
  const router = useRouter();

  const sync = async () => {
    setSyncing(true);
    const prev = await previewProviderSync(provider.id);
    setSyncing(false);
    if (!prev.ok) {
      Swal.fire("Gagal mengambil model", prev.error, "error");
      return;
    }
    const { missing, newModels } = prev.data!;
    const list = missing.length > 0 ? `<ul style="text-align:left">${missing.slice(0, 15).map((m) => `<li>${m.model_id.replace(/[<>&"']/g, "")}</li>`).join("")}</ul>` : "";
    const ask = await Swal.fire({
      title: missing.length > 0 ? `${missing.length} model hilang di provider` : "Semua model masih ada",
      html: `${newModels.length} model baru tersedia di provider (impor lewat Ambil dari provider).<br/>${missing.length > 0 ? "Tandai yang hilang sebagai nonaktif? Rute fitur tidak dihapus; fitur memakai model cadangannya." + list : ""}`,
      icon: missing.length > 0 ? "warning" : "info",
      showCancelButton: missing.length > 0,
      confirmButtonText: missing.length > 0 ? "Nonaktifkan yang hilang" : "Tutup",
      cancelButtonText: "Batal",
    });
    if (!ask.isConfirmed || missing.length === 0) return;
    setSyncing(true);
    const res = await syncProviderModels(provider.id);
    setSyncing(false);
    if (!res.ok) Swal.fire("Gagal", res.error, "error");
    else {
      const affected = res.data!.routesAffected;
      Swal.fire({ icon: "success", title: `${res.data!.deactivated.length} model dinonaktifkan`, text: affected.length > 0 ? `Rute terdampak (jatuh ke cadangan): ${affected.join(", ")}` : "Tidak ada rute yang terdampak.", timer: 3500, showConfirmButton: false });
      router.refresh();
    }
  };

  return (
    <section className="bg-card border border-border rounded-card overflow-hidden">
      <div className="p-4 flex flex-col sm:flex-row sm:items-center gap-3 bg-muted/30">
        <h2 className="font-bold text-foreground flex-1">
          {provider.name} <span className="text-sm font-normal text-muted-foreground">({models.length} model)</span>
        </h2>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setMode("import")} className={`${buttonClass} bg-muted hover:bg-muted/80 text-foreground`}>
            <DownloadCloud className="w-4 h-4" /> Ambil dari provider
          </button>
          <button onClick={sync} disabled={syncing} className={`${buttonClass} bg-muted hover:bg-muted/80 text-foreground`}>
            {syncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} Sinkronkan model
          </button>
          <button onClick={() => setMode("add")} className={`${buttonClass} bg-brand-solid text-on-brand`}>
            <Plus className="w-4 h-4" /> Model
          </button>
        </div>
      </div>
      {mode === "add" && (
        <div className="p-4 border-t border-border">
          <ModelForm providerId={provider.id} pricingReady={pricingReady} onDone={() => setMode("idle")} />
        </div>
      )}
      {mode === "import" && (
        <ImportPanel providerId={provider.id} providerName={provider.name} onDone={() => setMode("idle")} />
      )}
      {models.map((m) => (
        <ModelRow key={m.id} model={m} pricingReady={pricingReady} />
      ))}
    </section>
  );
}

export default function ModelManager({ providers, models, pricingReady, autoImportId }: { providers: ProviderOption[]; models: ModelView[]; pricingReady: boolean; autoImportId?: string }) {
  if (providers.length === 0) {
    return <p className="text-muted-foreground text-sm">Tambahkan provider terlebih dahulu di tab Provider AI.</p>;
  }
  return (
    <div className="space-y-6">
      {providers.map((p) => (
        <ProviderSection key={p.id} provider={p} models={models.filter((m) => m.providerId === p.id)} pricingReady={pricingReady} autoImport={p.id === autoImportId} />
      ))}
    </div>
  );
}
