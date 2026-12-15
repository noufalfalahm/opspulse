-- OpsPulse Production Security & Row Level Security (Idempotent)
-- Mengatur user_profiles, fungsi is_admin(), dan policy ketat tanpa akses anon.

create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'viewer' check (role in ('admin', 'viewer')),
  created_at timestamptz not null default now()
);

create index if not exists idx_user_profiles_role
  on public.user_profiles (role);

-- Pastikan kolom created_by otomatis terisi user yang sedang login
alter table public.incidents
  alter column created_by set default auth.uid();

-- Trigger otomatis membuat profil role 'viewer' setiap user baru terdaftar
create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  derived_name text;
begin
  derived_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Pengguna'
  );

  insert into public.user_profiles (id, full_name, role)
  values (new.id, derived_name, 'viewer')
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user_profile();

-- Backfill profil viewer secara idempoten untuk user auth yang sudah ada sebelumnya
insert into public.user_profiles (id, full_name, role)
select
  u.id,
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
    'Pengguna'
  ),
  'viewer'
from auth.users u
on conflict (id) do nothing;

-- Helper SECURITY DEFINER untuk memeriksa role admin tanpa rekursi policy RLS
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Hak akses tabel & sequence untuk role authenticated (keamanan baris tetap dijaga RLS)
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.incidents to authenticated;
grant usage, select on sequence public.incident_code_seq to authenticated;
grant select, insert, update, delete on table public.grafana_sync_logs to authenticated;
grant select, update, delete on table public.user_profiles to authenticated;

-- Aktifkan RLS pada seluruh tabel
alter table public.incidents enable row level security;
alter table public.grafana_sync_logs enable row level security;
alter table public.user_profiles enable row level security;

-- Hapus policy permisif lama dari migrasi awal
drop policy if exists incidents_read_policy on public.incidents;
drop policy if exists incidents_insert_policy on public.incidents;
drop policy if exists incidents_update_policy on public.incidents;
drop policy if exists incidents_delete_policy on public.incidents;
drop policy if exists grafana_sync_logs_read_policy on public.grafana_sync_logs;

-- Policy tabel user_profiles (user membaca profil sendiri; admin mengelola profil)
drop policy if exists user_profiles_select_policy on public.user_profiles;
create policy user_profiles_select_policy
  on public.user_profiles
  for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists user_profiles_update_policy on public.user_profiles;
create policy user_profiles_update_policy
  on public.user_profiles
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists user_profiles_delete_policy on public.user_profiles;
create policy user_profiles_delete_policy
  on public.user_profiles
  for delete
  to authenticated
  using (public.is_admin());

-- Policy ketat tabel incidents (SELECT hanya authenticated; mutasi hanya admin)
drop policy if exists incidents_authenticated_select on public.incidents;
create policy incidents_authenticated_select
  on public.incidents
  for select
  to authenticated
  using (true);

drop policy if exists incidents_admin_insert on public.incidents;
create policy incidents_admin_insert
  on public.incidents
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists incidents_admin_update on public.incidents;
create policy incidents_admin_update
  on public.incidents
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists incidents_admin_delete on public.incidents;
create policy incidents_admin_delete
  on public.incidents
  for delete
  to authenticated
  using (public.is_admin());

-- Policy ketat tabel grafana_sync_logs (SELECT hanya authenticated; mutasi hanya admin)
drop policy if exists grafana_sync_logs_authenticated_select on public.grafana_sync_logs;
create policy grafana_sync_logs_authenticated_select
  on public.grafana_sync_logs
  for select
  to authenticated
  using (true);

drop policy if exists grafana_sync_logs_admin_insert on public.grafana_sync_logs;
create policy grafana_sync_logs_admin_insert
  on public.grafana_sync_logs
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists grafana_sync_logs_admin_update on public.grafana_sync_logs;
create policy grafana_sync_logs_admin_update
  on public.grafana_sync_logs
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists grafana_sync_logs_admin_delete on public.grafana_sync_logs;
create policy grafana_sync_logs_admin_delete
  on public.grafana_sync_logs
  for delete
  to authenticated
  using (public.is_admin());
