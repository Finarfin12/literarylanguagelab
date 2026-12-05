"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { AlertTriangle, FlaskConical, Layers, Loader2, Save, Search } from "lucide-react";
import type { AIFeature, AICapability } from "@/lib/ai/features";
import { eligibleModels, routeWarnings } from "@/lib/ai/routing-rules";
import { bulkSetRoute, saveRoute, testFeatureRoute } from "../ai-actions";
import { buttonClass, inputClass } from "../_lib/ui";

export interface ModelOption {
  id: string;
  name: string;
  providerName: string;
  capabilities: string[];
  available: boolean;
}

export interface RouteView {
  modelId: string | null;
  fallbackModelId: string | null;
  temperature: number | null;
  maxTokens: number | null;
}

function FeatureRow({ feature, models, route }: { feature: AIFeature; models: ModelOption[]; route?: RouteView }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const [testing, setTesting] = useState(false);
  // P4: hanya model aktif dengan kemampuan yang dibutuhkan; model yang sedang dipilih tetap tampil (bertanda) supaya tidak hilang diam-diam.
  const eligible = eligibleModels(feature, models);
  const selectedIds = [route?.modelId, route?.fallbackModelId].filter((v): v is string => !!v);
  const stale = models.filter((m) => selectedIds.includes(m.id) && !eligible.some((e) => e.id === m.id));
  const warnings = routeWarnings(feature, route, models);

  const runTest = async () => {
    setTesting(true);
    const res = await testFeatureRoute(feature.key);
    setTesting(false);
    if (!res.ok) {
      Swal.fire("Uji gagal", res.error, "error");
      return;
    }
    const d = res.data!;
    const esc = (v: string) => v.replace(/[<>&"']/g, "");
    Swal.fire({ icon: "success", title: "Fitur berjalan", html: `Model: <b>${esc(d.model)}</b> · ${esc(d.provider)}${d.usedFallback ? " (cadangan)" : ""}<br/>Latensi: ${d.latencyMs} ms<br/>Balasan: <i>${esc(d.reply || "-")}</i>` });
  };

  const submit = (formData: FormData) => {
    startTransition(async () => {
      const res = await saveRoute(formData);
      if (!res.ok) {
        Swal.fire("Gagal", res.error, "error");
        return;
      }
      Swal.fire({ icon: "success", title: "Tersimpan", text: feature.label, timer: 1200, showConfirmButton: false });
      router.refresh();
    });
  };

  const options = (
    <>
      {stale.map((m) => (
        <option key={m.id} value={m.id} disabled>
          {m.name} · {m.providerName} ({m.available ? "tidak cocok" : "nonaktif"})
        </option>
      ))}
      {eligible.map((m) => (
        <option key={m.id} value={m.id}>
          {m.name} · {m.providerName}
        </option>
      ))}
    </>
  );

  return (
    <form action={submit} className="p-4 border-t border-border grid grid-cols-1 lg:grid-cols-[1.2fr_1.5fr_1.5fr_0.6fr_0.7fr_auto] gap-3 lg:items-end">
      <input type="hidden" name="feature_key" value={feature.key} />
      <div>
        <p className="font-bold text-foreground text-sm">{feature.label}</p>
        <p className="text-xs text-muted-foreground">
          {feature.key}
          {feature.requires !== "text" && <span className="ml-1 text-brand-ink font-bold uppercase">· butuh {feature.requires}</span>}
        </p>
      </div>
      <label className="space-y-1 block">
        <span className="text-xs text-muted-foreground lg:sr-only">Model utama</span>
        <select name="model_id" defaultValue={route?.modelId ?? ""} className={inputClass} aria-label="Model utama">
          <option value="">Default (GROQ_API_KEY)</option>
          {options}
        </select>
      </label>
      <label className="space-y-1 block">
        <span className="text-xs text-muted-foreground lg:sr-only">Model cadangan</span>
        <select name="fallback_model_id" defaultValue={route?.fallbackModelId ?? ""} className={inputClass} aria-label="Model cadangan">
          <option value="">Tanpa cadangan</option>
          {options}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3 lg:contents">
        <label className="space-y-1 block">
          <span className="text-xs text-muted-foreground lg:sr-only">Temperature</span>
          <input name="temperature" type="number" step="0.1" min="0" max="2" defaultValue={route?.temperature ?? ""} placeholder="auto" className={inputClass} aria-label="Temperature" />
        </label>
        <label className="space-y-1 block">
          <span className="text-xs text-muted-foreground lg:sr-only">Max tokens</span>
          <input name="max_tokens" type="number" min="1" defaultValue={route?.maxTokens ?? ""} placeholder="auto" className={inputClass} aria-label="Max tokens" />
        </label>
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={`${buttonClass} bg-brand-solid text-on-brand`}>
          {pending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span className="lg:sr-only">Simpan</span>
        </button>
        <button type="button" onClick={runTest} disabled={testing || feature.requires === "vision"} className={`${buttonClass} bg-muted text-foreground hover:bg-muted/80`} aria-label={`Uji ${feature.label}`} title={feature.requires === "vision" ? "Uji otomatis belum mendukung vision" : "Uji fitur ini"}>
          {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <FlaskConical className="w-4 h-4" />}
        </button>
      </div>
      {warnings.length > 0 && (
        <p className="lg:col-span-6 flex items-start gap-2 text-xs text-warning-ink bg-warning-tint rounded-control px-3 py-2" role="status">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {warnings.join(" ")}
        </p>
      )}
    </form>
  );
}

const SCOPE_CAPS: { key: AICapability; label: string }[] = [
  { key: "text", label: "Semua fitur teks" },
  { key: "vision", label: "Semua fitur vision (OCR)" },
];

function BulkPanel({ features, models }: { features: AIFeature[]; models: ModelOption[] }) {
  const groups = [...new Set(features.map((f) => f.group))];
  const [scope, setScope] = useState("cap:text");
  const [modelId, setModelId] = useState("");
  const [fallbackId, setFallbackId] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const asScope = () => (scope.startsWith("cap:") ? { requires: scope.slice(4) as AICapability } : { group: scope.slice(6) });
  const requires = scope.startsWith("cap:") ? (scope.slice(4) as AICapability) : null;
  const pool = models.filter((m) => m.available && (requires ? m.capabilities.includes(requires) : m.capabilities.includes("text")));
  const count = features.filter((f) => (requires ? f.requires === requires : f.group === scope.slice(6))).length;

  const apply = () => {
    startTransition(async () => {
      const ok = await Swal.fire({
        title: `Terapkan ke ${count} fitur?`,
        text: "Model utama (dan cadangan) semua fitur di cakupan ini diganti. Pengaturan temperature/max tokens tetap.",
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Terapkan",
        cancelButtonText: "Batal",
      });
      if (!ok.isConfirmed) return;
      const res = await bulkSetRoute(asScope(), modelId || null, fallbackId || null);
      if (!res.ok) {
        Swal.fire("Gagal", res.error, "error");
        return;
      }
      const d = res.data!;
      Swal.fire({
        icon: d.skipped.length > 0 ? "warning" : "success",
        title: `${d.updated} fitur diperbarui`,
        text: d.skipped.length > 0 ? `${d.skipped.length} dilewati: ${d.skipped.slice(0, 3).map((x) => x.feature_key).join(", ")}${d.skipped.length > 3 ? "…" : ""} (${d.skipped[0].reason})` : undefined,
      });
      router.refresh();
    });
  };

  return (
    <section className="bg-card border border-border rounded-card p-4 space-y-3" aria-label="Aksi massal">
      <h2 className="font-bold text-foreground flex items-center gap-2">
        <Layers className="w-4 h-4" /> Aksi massal
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-[1fr_1.4fr_1.4fr_auto] gap-3 md:items-end">
        <label className="space-y-1 block">
          <span className="text-xs text-muted-foreground">Cakupan</span>
          <select value={scope} onChange={(e) => setScope(e.target.value)} className={inputClass} aria-label="Cakupan">
            {SCOPE_CAPS.map((c) => (
              <option key={c.key} value={`cap:${c.key}`}>
                {c.label}
              </option>
            ))}
            {groups.map((g) => (
              <option key={g} value={`group:${g}`}>
                Grup {g}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 block">
          <span className="text-xs text-muted-foreground">Model utama</span>
          <select value={modelId} onChange={(e) => setModelId(e.target.value)} className={inputClass} aria-label="Model utama massal">
            <option value="">Default (GROQ_API_KEY)</option>
            {pool.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} · {m.providerName}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 block">
          <span className="text-xs text-muted-foreground">Model cadangan</span>
          <select value={fallbackId} onChange={(e) => setFallbackId(e.target.value)} className={inputClass} aria-label="Model cadangan massal">
            <option value="">Tanpa cadangan</option>
            {pool.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} · {m.providerName}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={apply} disabled={pending || count === 0} className={`${buttonClass} bg-brand-solid text-on-brand`}>
          {pending && <Loader2 className="w-4 h-4 animate-spin" />} Terapkan ke {count} fitur
        </button>
      </div>
      <p className="text-xs text-muted-foreground">Hanya model aktif yang cocok dengan kemampuan cakupan yang ditawarkan; fitur yang tidak cocok dilewati dan dilaporkan.</p>
    </section>
  );
}

export default function RoutingTable({
  features,
  models,
  routes,
}: {
  features: AIFeature[];
  models: ModelOption[];
  routes: Record<string, RouteView>;
}) {
  const [query, setQuery] = useState("");
  const q = query.toLowerCase();
  const shown = features.filter((f) => f.label.toLowerCase().includes(q) || f.key.includes(q));
  const groups = [...new Set(shown.map((f) => f.group))];

  return (
    <div className="space-y-6">
      <BulkPanel features={features} models={models} />
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari fitur..." className={`${inputClass} pl-9`} />
      </div>
      <p className="text-xs text-muted-foreground">
        Temperature / max tokens kosong (&quot;auto&quot;) berarti memakai nilai bawaan route, lalu nilai default model.
      </p>

      {groups.map((group) => (
        <section key={group} className="bg-card border border-border rounded-card overflow-hidden">
          <div className="px-4 py-3 bg-muted/30">
            <h2 className="font-bold text-foreground">{group}</h2>
            <div className="hidden lg:grid grid-cols-[1.2fr_1.5fr_1.5fr_0.6fr_0.7fr_auto] gap-3 mt-2 text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
              <span>Fitur</span>
              <span>Model utama</span>
              <span>Model cadangan</span>
              <span>Temp</span>
              <span>Max tokens</span>
              <span className="w-11" />
            </div>
          </div>
          {shown
            .filter((f) => f.group === group)
            .map((f) => (
              <FeatureRow key={f.key} feature={f} models={models} route={routes[f.key]} />
            ))}
        </section>
      ))}
    </div>
  );
}
