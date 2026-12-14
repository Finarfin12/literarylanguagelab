export function detailError(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  const status = error && typeof error === "object" && "status" in error ? error.status : undefined;
  if (message === "DETAIL_INCOMPLETE" || message === "DETAIL_OVERSIZE") return { status: 422, code: "too_long", retryable: false, error: "Kalimat ini terlalu panjang untuk dianalisis lengkap. Pilih bagian kalimat yang lebih pendek." };
  if (status === 429) return { status: 429, code: "rate_limited", retryable: true, error: "Batas penyedia analisis sementara tercapai. Tunggu sebentar sebelum mencoba lagi." };
  if (status === 413) return { status: 422, code: "too_long", retryable: false, error: "Kalimat ini terlalu panjang untuk kapasitas penyedia. Pilih bagian yang lebih pendek." };
  if (message === "DETAIL_CANCELLED" || message === "Timeout" || (error instanceof Error && ["AbortError", "TimeoutError"].includes(error.name))) return { status: 504, code: "timeout", retryable: true, error: "Waktu analisis habis. Pilih kalimat lebih pendek atau coba lagi nanti." };
  if (message === "DETAIL_DISABLED") return { status: 503, code: "disabled", retryable: false, error: "Analisis detail sedang tidak tersedia." };
  if ((error instanceof Error && error.name === "ProviderError" && status === undefined) || (typeof status === "number" && status >= 500)) return { status: 502, code: "provider_unavailable", retryable: true, error: "Penyedia analisis sedang bermasalah. Coba lagi nanti." };
  return { status: 422, code: "invalid_analysis", retryable: false, error: "Struktur kalimat belum dapat dianalisis dengan tepat. Pilih bagian yang lebih pendek." };
}
