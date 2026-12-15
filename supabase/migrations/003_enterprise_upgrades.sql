-- OpsPulse Enterprise Upgrades (Idempotent)
-- 1. Kolom email di user_profiles untuk Manajemen User di UI Admin
-- 2. Tabel & trigger Audit Trail (incident_activity_logs)
-- 3. SQL RPC get_incident_kpis untuk agregasi KPI server-side

-- 1. Tambah kolom email di user_profiles + backfill + perbarui trigger
alter table public.user_profiles
  add column if not exists email text not null default '';

update public.user_profiles p
set email = coalesce(u.email, '')
from auth.users u
where p.id = u.id
  and (p.email is null or p.email = '');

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

  insert into public.user_profiles (id, full_name, email, role)
  values (new.id, derived_name, coalesce(new.email, ''), 'viewer')
  on conflict (id) do update
    set email = excluded.email;

  return new;
end;
$$;

-- 2. Tabel Audit Trail / Timeline Insiden
create table if not exists public.incident_activity_logs (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  actor_name text not null default 'Sistem',
  action text not null check (char_length(trim(action)) >= 2),
  note text not null default '' check (char_length(note) <= 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_incident_activity_incident_created
  on public.incident_activity_logs (incident_id, created_at desc);

grant select, insert on table public.incident_activity_logs to authenticated;
grant all privileges on table public.incident_activity_logs to service_role;

alter table public.incident_activity_logs enable row level security;

drop policy if exists incident_activity_authenticated_select on public.incident_activity_logs;
create policy incident_activity_authenticated_select
  on public.incident_activity_logs
  for select
  to authenticated
  using (true);

drop policy if exists incident_activity_admin_insert on public.incident_activity_logs;
create policy incident_activity_admin_insert
  on public.incident_activity_logs
  for insert
  to authenticated
  with check (public.is_admin());

-- Trigger otomatis mencatat pembuatan & perubahan status/prioritas insiden
create or replace function public.log_incident_audit_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_name text;
begin
  select coalesce(nullif(trim(full_name), ''), nullif(trim(email), ''), 'Sistem')
    into v_actor_name
  from public.user_profiles
  where id = auth.uid();

  if v_actor_name is null then
    v_actor_name := case when new.source = 'grafana' then 'Grafana Webhook' else 'Sistem' end;
  end if;

  if tg_op = 'INSERT' then
    insert into public.incident_activity_logs (incident_id, actor_id, actor_name, action, note)
    values (
      new.id,
      auth.uid(),
      v_actor_name,
      'Insiden dibuat',
      'Status awal: ' || new.status || ' · Prioritas: ' || new.priority
    );
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if old.status is distinct from new.status then
      insert into public.incident_activity_logs (incident_id, actor_id, actor_name, action, note)
      values (
        new.id,
        auth.uid(),
        v_actor_name,
        'Status diubah',
        old.status || ' → ' || new.status
      );
    end if;

    if old.priority is distinct from new.priority then
      insert into public.incident_activity_logs (incident_id, actor_id, actor_name, action, note)
      values (
        new.id,
        auth.uid(),
        v_actor_name,
        'Prioritas diubah',
        old.priority || ' → ' || new.priority
      );
    end if;
    return new;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_incidents_audit_log on public.incidents;
create trigger trg_incidents_audit_log
  after insert or update on public.incidents
  for each row
  execute function public.log_incident_audit_event();

-- 3. SQL RPC Agregasi KPI Server-Side (SECURITY INVOKER, mematuhi RLS)
create or replace function public.get_incident_kpis(
  p_time_range text default '30d',
  p_category text default 'all'
)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with filtered as (
    select *
    from public.incidents
    where (p_category = 'all' or category = p_category)
      and (
        p_time_range = 'all'
        or (p_time_range = '7d' and occurred_at >= current_date - interval '6 days')
        or (p_time_range = '30d' and occurred_at >= current_date - interval '29 days')
      )
  )
  select jsonb_build_object(
    'total', count(*),
    'open', count(*) filter (where status in ('Terbuka', 'Investigasi')),
    'avg_mttr', coalesce(round(avg(duration_minutes)), 0),
    'sla_rate', coalesce(
      round(
        (count(*) filter (
          where (priority = 'Kritis' and duration_minutes <= 60)
             or (priority = 'Tinggi' and duration_minutes <= 180)
             or (priority = 'Sedang' and duration_minutes <= 360)
             or (priority = 'Rendah' and duration_minutes <= 720)
        )::numeric / nullif(count(*), 0)) * 100,
        1
      ),
      0
    )
  )
  from filtered;
$$;

revoke all on function public.get_incident_kpis(text, text) from public;
grant execute on function public.get_incident_kpis(text, text) to authenticated;
