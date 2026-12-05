-- Migration 0033: MCP admin (v6 PR admin-mcp, spek docs/v6/13). Aman dijalankan ulang.
-- Token akses pribadi admin (hanya hash SHA-256 yang disimpan) + audit setiap panggilan alat MCP.
-- Dibaca admin lewat RLS (hanya milik sendiri); ditulis hanya oleh server (service role) di app/api/mcp dan /admin/mcp.
-- Kode tetap jalan sebelum migrasi ini: halaman /admin/mcp menampilkan pemberitahuan dan /api/mcp menjawab 503.
-- Bergantung pada 0002 (public.is_admin()).
--
-- ROLLBACK:
--   DROP TABLE IF EXISTS admin_mcp_audit;
--   DROP TABLE IF EXISTS admin_mcp_tokens;

CREATE TABLE IF NOT EXISTS admin_mcp_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  token_hash TEXT NOT NULL UNIQUE,               -- SHA-256 heksadesimal dari token mentah
  token_hint TEXT,                               -- 4 karakter terakhir, hanya untuk dikenali di daftar
  expires_at TIMESTAMPTZ NOT NULL,
  last_used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS admin_mcp_tokens_user_idx ON admin_mcp_tokens (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS admin_mcp_audit (
  id BIGSERIAL PRIMARY KEY,
  token_id UUID REFERENCES admin_mcp_tokens(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  tool TEXT NOT NULL,
  args_summary JSONB,                            -- argumen diringkas: string panjang dipotong, nama berbau rahasia disembunyikan
  status TEXT NOT NULL CHECK (status IN ('ok', 'error', 'denied')),
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS admin_mcp_audit_user_idx ON admin_mcp_audit (user_id, created_at DESC);

ALTER TABLE admin_mcp_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_mcp_audit ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read own mcp tokens" ON admin_mcp_tokens;
CREATE POLICY "Admins read own mcp tokens" ON admin_mcp_tokens
  FOR SELECT USING (public.is_admin() AND user_id = auth.uid());

DROP POLICY IF EXISTS "Admins read own mcp audit" ON admin_mcp_audit;
CREATE POLICY "Admins read own mcp audit" ON admin_mcp_audit
  FOR SELECT USING (public.is_admin() AND user_id = auth.uid());
-- Tanpa policy insert/update/delete: hanya service role yang bisa menulis.
