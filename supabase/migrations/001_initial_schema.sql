-- OpsPulse Initial PostgreSQL Schema (Idempotent)
-- Mendukung entitas insiden operasional, deduplikasi Grafana, dan audit sync log.

create extension if not exists pgcrypto;

create sequence if not exists public.incident_code_seq
  as bigint
  start with 1001
  increment by 1;

create table if not exists public.incidents (
  id uuid primary key default gen_random_uuid(),
  incident_code text unique not null default ('INC-' || nextval('public.incident_code_seq')::text),
  title text not null check (char_length(trim(title)) between 3 and 160),
  category text not null check (
    category in (
      'API Gateway',
      'Basis Data',
      'Autentikasi',
      'Pembayaran',
      'Infrastruktur'
    )
  ),
  priority text not null check (
    priority in ('Kritis', 'Tinggi', 'Sedang', 'Rendah')
  ),
  status text not null check (
    status in ('Terbuka', 'Investigasi', 'Selesai', 'Ditutup')
  ),
  occurred_at date not null default current_date,
  duration_minutes integer not null default 1 check (duration_minutes between 1 and 10080),
  assignee text not null default 'On-Call SRE' check (char_length(trim(assignee)) >= 2),
  summary text not null default '' check (char_length(summary) <= 1000),
  external_id text unique,
  source text not null default 'manual' check (
    source in ('manual', 'grafana', 'csv_import')
  ),
  raw_metadata jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.grafana_sync_logs (
  id uuid primary key default gen_random_uuid(),
  trigger_type text not null check (trigger_type in ('webhook', 'pull')),
  records_synced integer not null default 0 check (records_synced >= 0),
  status text not null check (status in ('success', 'partial', 'error')),
  error_message text,
  synced_at timestamptz not null default now()
);

-- Trigger otomatis untuk memperbarui kolom updated_at
create or replace function public.set_incidents_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_incidents_updated_at on public.incidents;
create trigger trg_incidents_updated_at
  before update on public.incidents
  for each row
  execute function public.set_incidents_updated_at();

-- Index untuk mempercepat filter global, pengurutan, dan upsert deduplikasi
create index if not exists idx_incidents_created_at
  on public.incidents (created_at desc);

create index if not exists idx_incidents_occurred_at
  on public.incidents (occurred_at desc);

create index if not exists idx_incidents_status
  on public.incidents (status);

create index if not exists idx_incidents_category
  on public.incidents (category);

create index if not exists idx_incidents_external_id
  on public.incidents (external_id)
  where external_id is not null;

create index if not exists idx_grafana_sync_logs_synced_at
  on public.grafana_sync_logs (synced_at desc);

-- Row Level Security (RLS)
alter table public.incidents enable row level security;
alter table public.grafana_sync_logs enable row level security;

-- Kebijakan akses dashboard operasional (perketat ke `authenticated` saat auth aktif)
drop policy if exists incidents_read_policy on public.incidents;
create policy incidents_read_policy
  on public.incidents
  for select
  to anon, authenticated
  using (true);

drop policy if exists incidents_insert_policy on public.incidents;
create policy incidents_insert_policy
  on public.incidents
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists incidents_update_policy on public.incidents;
create policy incidents_update_policy
  on public.incidents
  for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists incidents_delete_policy on public.incidents;
create policy incidents_delete_policy
  on public.incidents
  for delete
  to anon, authenticated
  using (true);

drop policy if exists grafana_sync_logs_read_policy on public.grafana_sync_logs;
create policy grafana_sync_logs_read_policy
  on public.grafana_sync_logs
  for select
  to anon, authenticated
  using (true);

-- Aktifkan publikasi Supabase Realtime untuk tabel incidents secara idempoten
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'incidents'
  ) then
    alter publication supabase_realtime add table public.incidents;
  end if;
end $$;
