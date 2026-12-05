// lib/ai/presets.ts
// Preset untuk form "Tambah provider": hanya mengisi nama + base URL (semua bisa diubah admin).
// URL diverifikasi dari dokumentasi resmi masing-masing pada 5 Des 2026 (lihat docs/v6/M-REPORT.md, bagian "Sumber preset").
// Semua endpoint di bawah mengikuti format OpenAI-compatible (`GET {base}/models`, `POST {base}/chat/completions`).

export interface ProviderPreset {
  key: string;
  name: string;
  baseUrl: string;
  /** Endpoint di komputer sendiri: butuh `allow_private_network`. */
  local?: boolean;
  /** Provider mendukung alur OAuth untuk membuat API key (hanya OpenRouter). */
  oauth?: boolean;
  /** Catatan singkat untuk admin (bahasa Indonesia). */
  note?: string;
  /** Halaman dokumentasi resmi tempat URL diverifikasi. */
  docs: string;
}

export const PROVIDER_PRESETS: ProviderPreset[] = [
  { key: "openai", name: "OpenAI", baseUrl: "https://api.openai.com/v1", docs: "https://platform.openai.com/docs/api-reference/models/list" },
  {
    key: "anthropic",
    name: "Anthropic (Claude)",
    baseUrl: "https://api.anthropic.com/v1/",
    note: "Lapisan kompatibel OpenAI dari Anthropic; daftar model otomatis bisa tidak tersedia, tambahkan model manual bila perlu.",
    docs: "https://platform.claude.com/docs/en/cli-sdks-libraries/libraries/openai-sdk",
  },
  {
    key: "gemini",
    name: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai/",
    docs: "https://ai.google.dev/gemini-api/docs/openai",
  },
  {
    key: "openrouter",
    name: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    oauth: true,
    note: "Bisa disambungkan lewat tombol Hubungkan OpenRouter (OAuth), tanpa menyalin API key.",
    docs: "https://openrouter.ai/docs/guides/overview/auth/oauth",
  },
  { key: "groq", name: "Groq", baseUrl: "https://api.groq.com/openai/v1", docs: "https://console.groq.com/docs/openai" },
  { key: "mistral", name: "Mistral", baseUrl: "https://api.mistral.ai/v1", docs: "https://docs.mistral.ai/api/endpoint/models" },
  { key: "deepseek", name: "DeepSeek", baseUrl: "https://api.deepseek.com", docs: "https://api-docs.deepseek.com/" },
  { key: "together", name: "Together AI", baseUrl: "https://api.together.ai/v1", docs: "https://docs.together.ai/docs/openai-api-compatibility" },
  { key: "ollama", name: "Ollama (lokal)", baseUrl: "http://localhost:11434/v1", local: true, docs: "https://docs.ollama.com/api/openai-compatibility" },
  { key: "lmstudio", name: "LM Studio (lokal)", baseUrl: "http://localhost:1234/v1", local: true, docs: "https://lmstudio.ai/docs/developer/openai-compat" },
  { key: "custom", name: "", baseUrl: "", docs: "" },
];

export function findPreset(key: string): ProviderPreset | undefined {
  return PROVIDER_PRESETS.find((p) => p.key === key);
}

/** Cocokkan base URL tersimpan dengan preset (abaikan garis miring akhir). */
export function presetForUrl(baseUrl: string): ProviderPreset | undefined {
  const norm = (u: string) => u.replace(/\/+$/, "").toLowerCase();
  return PROVIDER_PRESETS.find((p) => p.baseUrl && norm(p.baseUrl) === norm(baseUrl));
}

export const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
