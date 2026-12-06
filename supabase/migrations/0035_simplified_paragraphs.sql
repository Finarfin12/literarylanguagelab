-- Cache teks domain publik: akses hanya lewat service role pada server.
create table if not exists public.simplified_paragraphs (
  text_hash text not null check (text_hash ~ '^[a-f0-9]{64}$'),
  level text not null check (level in ('A1','A2','B1','B2','C1')),
  rules_version integer not null,
  simplified text not null,
  coverage_pct numeric check (coverage_pct between 0 and 100),
  meets_target boolean,
  created_at timestamptz not null default now(),
  primary key (text_hash, level, rules_version)
);
alter table public.simplified_paragraphs enable row level security;
revoke all on public.simplified_paragraphs from public, anon, authenticated;
grant all on public.simplified_paragraphs to service_role;
-- Tidak ada policy browser. Service role melewati RLS.
-- ROLLBACK (menghapus cache): drop table if exists public.simplified_paragraphs;
