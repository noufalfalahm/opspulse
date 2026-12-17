-- OpsPulse Team Claim, Admin Release, and Auto-Close Policy (Idempotent)
-- 1. Tabel log penutupan otomatis (incident_autoclose_logs) + RLS & GRANT
-- 2. RPC claim_incident(uuid): semua anggota terautentikasi bisa klaim insiden Terbuka (terkunci 1 orang)
-- 3. RPC release_incident(uuid): khusus Admin untuk melepas insiden kembali ke Terbuka
-- 4. RPC auto_close_old_incidents(days, include_open): khusus Admin, default 14 hari + mencatat log

-- 1. Tabel Log Auto-Close
create table if not exists public.incident_autoclose_logs (
  id uuid primary key default gen_random_uuid(),
  executed_at timestamptz not null default now(),
  executed_by text not null default 'Sistem',
  days_threshold integer not null default 14 check (days_threshold >= 1 and days_threshold <= 365),
  include_open boolean not null default false,
  closed_count integer not null default 0 check (closed_count >= 0),
  closed_codes text[] not null default '{}',
  note text not null default ''
);

create index if not exists idx_incident_autoclose_logs_executed_at
  on public.incident_autoclose_logs (executed_at desc);

grant select on table public.incident_autoclose_logs to authenticated;
grant all privileges on table public.incident_autoclose_logs to service_role;

alter table public.incident_autoclose_logs enable row level security;

drop policy if exists incident_autoclose_logs_select on public.incident_autoclose_logs;
create policy incident_autoclose_logs_select
  on public.incident_autoclose_logs
  for select
  to authenticated
  using (true);

-- 2. RPC: Klaim insiden oleh 1 anggota tim (Viewer/Operator maupun Admin)
create or replace function public.claim_incident(p_incident_id uuid)
returns public.incidents
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_actor_name text;
  v_role text;
  v_row public.incidents;
  v_updated public.incidents;
begin
  if v_uid is null then
    raise exception 'Autentikasi diperlukan untuk mengambil alih insiden.';
  end if;

  select
    coalesce(nullif(trim(full_name), ''), nullif(trim(email), ''), 'Anggota Tim'),
    role
  into v_actor_name, v_role
  from public.user_profiles
  where id = v_uid;

  if v_actor_name is null then
    v_actor_name := 'Anggota Tim';
    v_role := 'viewer';
  end if;

  select * into v_row
  from public.incidents
  where id = p_incident_id
  for update;

  if not found then
    raise exception 'Insiden tidak ditemukan.';
  end if;

  if v_row.status in ('Selesai', 'Ditutup') then
    raise exception 'Insiden yang sudah % tidak dapat diambil alih.', v_row.status;
  end if;

  if v_row.status = 'Investigasi' and v_role <> 'admin' then
    raise exception 'Insiden ini sudah sedang ditangani oleh %. Hubungi Admin jika perlu dilepas.', v_row.assignee;
  end if;

  update public.incidents
  set status = 'Investigasi',
      assignee = v_actor_name,
      updated_at = now()
  where id = p_incident_id
  returning * into v_updated;

  insert into public.incident_activity_logs (incident_id, actor_id, actor_name, action, note)
  values (
    p_incident_id,
    v_uid,
    v_actor_name,
    'Insiden diklaim',
    'Diambil alih oleh ' || v_actor_name || ' untuk ditangani (status Investigasi).'
  );

  return v_updated;
end;
$$;

revoke all on function public.claim_incident(uuid) from public;
grant execute on function public.claim_incident(uuid) to authenticated;

-- 3. RPC: Lepas insiden kembali ke Terbuka (Khusus Admin)
create or replace function public.release_incident(p_incident_id uuid)
returns public.incidents
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_actor_name text;
  v_row public.incidents;
  v_updated public.incidents;
begin
  if v_uid is null or not public.is_admin() then
    raise exception 'Hanya Admin yang dapat melepas penanganan insiden.';
  end if;

  select coalesce(nullif(trim(full_name), ''), nullif(trim(email), ''), 'Admin')
    into v_actor_name
  from public.user_profiles
  where id = v_uid;

  select * into v_row
  from public.incidents
  where id = p_incident_id
  for update;

  if not found then
    raise exception 'Insiden tidak ditemukan.';
  end if;

  if v_row.status in ('Selesai', 'Ditutup') then
    raise exception 'Insiden sudah berstatus %.', v_row.status;
  end if;

  update public.incidents
  set status = 'Terbuka',
      assignee = 'On-Call SRE',
      updated_at = now()
  where id = p_incident_id
  returning * into v_updated;

  insert into public.incident_activity_logs (incident_id, actor_id, actor_name, action, note)
  values (
    p_incident_id,
    v_uid,
    coalesce(v_actor_name, 'Admin'),
    'Insiden dilepas Admin',
    'Penanganan sebelumnya oleh ' || v_row.assignee || ' dilepas. Status kembali Terbuka agar dapat diklaim anggota lain.'
  );

  return v_updated;
end;
$$;

revoke all on function public.release_incident(uuid) from public;
grant execute on function public.release_incident(uuid) to authenticated;

-- 4. RPC: Auto-Close insiden lama (default 14 hari, khusus Admin, mencatat log)
create or replace function public.auto_close_old_incidents(
  p_days integer default 14,
  p_include_open boolean default false,
  p_log_empty boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_actor_name text;
  v_days integer := greatest(1, least(365, coalesce(p_days, 14)));
  v_cutoff date := current_date - v_days;
  v_closed_codes text[] := '{}';
  v_closed_count integer := 0;
  v_note text;
begin
  if v_uid is null or not public.is_admin() then
    raise exception 'Hanya Admin yang dapat menjalankan penutupan otomatis insiden.';
  end if;

  select coalesce(nullif(trim(full_name), ''), nullif(trim(email), ''), 'Admin')
    into v_actor_name
  from public.user_profiles
  where id = v_uid;

  with candidates as (
    select id, incident_code
    from public.incidents
    where occurred_at <= v_cutoff
      and (
        status = 'Selesai'
        or (p_include_open and status in ('Terbuka', 'Investigasi'))
      )
    for update skip locked
  ),
  updated as (
    update public.incidents i
    set status = 'Ditutup',
        updated_at = now()
    from candidates c
    where i.id = c.id
    returning i.incident_code
  )
  select
    coalesce(array_agg(incident_code order by incident_code), '{}'),
    count(*)
  into v_closed_codes, v_closed_count
  from updated;

  v_note := case
    when v_closed_count = 0 then
      'Tidak ada insiden yang memenuhi kriteria > ' || v_days || ' hari.'
    when p_include_open then
      'Menutup otomatis ' || v_closed_count || ' insiden (termasuk Terbuka/Investigasi) lebih tua dari ' || v_days || ' hari.'
    else
      'Menutup otomatis ' || v_closed_count || ' insiden berstatus Selesai lebih tua dari ' || v_days || ' hari.'
  end;

  if v_closed_count > 0 or p_log_empty then
    insert into public.incident_autoclose_logs (
      executed_by,
      days_threshold,
      include_open,
      closed_count,
      closed_codes,
      note
    )
    values (
      coalesce(v_actor_name, 'Admin'),
      v_days,
      p_include_open,
      v_closed_count,
      v_closed_codes,
      v_note
    );
  end if;

  return jsonb_build_object(
    'closed_count', v_closed_count,
    'closed_codes', v_closed_codes,
    'days_threshold', v_days,
    'include_open', p_include_open,
    'note', v_note
  );
end;
$$;

revoke all on function public.auto_close_old_incidents(integer, boolean, boolean) from public;
grant execute on function public.auto_close_old_incidents(integer, boolean, boolean) to authenticated;
