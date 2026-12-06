-- Migration 0034: OAuth untuk MCP admin (v0.6.0, spek docs/v6/21). Aman dijalankan ulang.
-- Server otorisasi OAuth 2.1 kecil di dalam aplikasi: klien publik terdaftar otomatis (DCR), grant per persetujuan admin,
-- kode otorisasi sekali pakai (60 detik, hanya hash), token akses 1 jam dan refresh 30 hari (hanya hash SHA-256).
-- Semua tabel baru memakai RLS: satu policy SELECT (admin membaca grant miliknya sendiri); semua tulis hanya lewat service role di server.
-- Kode tetap jalan sebelum migrasi ini: endpoint OAuth menjawab 503 dan /api/mcp tetap menerima token manual.
-- Bergantung pada 0002 (public.is_admin()) dan 0033 (admin_mcp_audit).
--
-- ROLLBACK:
--   ALTER TABLE admin_mcp_audit DROP COLUMN IF EXISTS grant_id;
--   DROP TABLE IF EXISTS mcp_oauth_tokens;
--   DROP TABLE IF EXISTS mcp_oauth_codes;
--   DROP TABLE IF EXISTS mcp_oauth_grants;
--   DROP TABLE IF EXISTS mcp_oauth_clients;

CREATE TABLE IF NOT EXISTS mcp_oauth_clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id TEXT NOT NULL UNIQUE,
  client_name TEXT NOT NULL CHECK (char_length(client_name) BETWEEN 1 AND 80),
  redirect_uris TEXT[] NOT NULL CHECK (cardinality(redirect_uris) BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_used_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS mcp_oauth_grants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES mcp_oauth_clients(id) ON DELETE CASCADE,
  scopes TEXT[] NOT NULL,
  resource TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS mcp_oauth_grants_user_idx ON mcp_oauth_grants (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS mcp_oauth_grants_client_idx ON mcp_oauth_grants (client_id);

CREATE TABLE IF NOT EXISTS mcp_oauth_codes (
  code_hash TEXT PRIMARY KEY,                    -- SHA-256 heksadesimal dari kode mentah
  grant_id UUID NOT NULL REFERENCES mcp_oauth_grants(id) ON DELETE CASCADE,
  code_challenge TEXT NOT NULL,
  redirect_uri TEXT NOT NULL,
  resource TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS mcp_oauth_codes_grant_idx ON mcp_oauth_codes (grant_id);
CREATE INDEX IF NOT EXISTS mcp_oauth_codes_expires_idx ON mcp_oauth_codes (expires_at);

CREATE TABLE IF NOT EXISTS mcp_oauth_tokens (
  token_hash TEXT PRIMARY KEY,                   -- SHA-256 heksadesimal dari token mentah
  grant_id UUID NOT NULL REFERENCES mcp_oauth_grants(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('access', 'refresh')),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,                           -- refresh: sudah dirotasi
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS mcp_oauth_tokens_grant_idx ON mcp_oauth_tokens (grant_id);
CREATE INDEX IF NOT EXISTS mcp_oauth_tokens_expires_idx ON mcp_oauth_tokens (expires_at);

-- Audit: panggilan lewat OAuth mencatat grant_id (token_id tetap untuk token manual).
ALTER TABLE admin_mcp_audit ADD COLUMN IF NOT EXISTS grant_id UUID REFERENCES mcp_oauth_grants(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS admin_mcp_audit_grant_idx ON admin_mcp_audit (grant_id);

ALTER TABLE mcp_oauth_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE mcp_oauth_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE mcp_oauth_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE mcp_oauth_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read own mcp oauth grants" ON mcp_oauth_grants;
CREATE POLICY "Admins read own mcp oauth grants" ON mcp_oauth_grants
  FOR SELECT USING (public.is_admin() AND user_id = auth.uid());
-- Tanpa policy lain: klien, kode, dan token hanya bisa dibaca/ditulis oleh service role.
