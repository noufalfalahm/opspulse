-- OpsPulse Multi-Purpose Categories Migration (Idempotent)
-- Memperluas kategori layanan untuk mendukung banyak dashboard Grafana sekaligus.

alter table public.incidents
  drop constraint if exists incidents_category_check;

alter table public.incidents
  add constraint incidents_category_check check (
    category in (
      'API Gateway',
      'Basis Data',
      'Autentikasi',
      'Pembayaran',
      'Infrastruktur',
      'Jaringan',
      'Keamanan',
      'Aplikasi Web'
    )
  );
