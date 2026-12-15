# OpsPulse — IT Operations & Incident Monitoring Dashboard

**OpsPulse** adalah aplikasi web dashboard monitoring insiden operasional IT (*production-grade*) yang dibangun menggunakan **React, TypeScript, Tailwind CSS, Recharts, dan Lucide**, terhubung penuh ke **Supabase (PostgreSQL, Auth, Realtime, Edge Functions)** dan terintegrasi langsung dengan **Prometheus + Grafana Alerting**.

![OpsPulse — Peta Topologi Layanan 3D](./docs/opspulse-topology-preview.jpg)

---

## Arsitektur Sistem (End-to-End)

```text
Prometheus (Metrics) ──► Grafana (32 Active Panels + Alert Rules)
                                │
                                │  Webhook POST (constant-time secret auth)
                                ▼
                  Supabase Edge Function (grafana-ingest)
                                │
                                │  Schema Validation + Deduplicated Upsert
                                ▼
             Supabase PostgreSQL (incidents, grafana_sync_logs, user_profiles)
                                │
                                │  Supabase Realtime (postgres_changes)
                                ▼
                 OpsPulse Web Dashboard (React + Vite + Tailwind)
```

---

## Fitur Utama

- **4 Metrik KPI Dinamis (Single Source of Truth):**
  - *Total Insiden*, *Insiden Aktif*, *Rata-rata MTTR*, dan *Kepatuhan SLA* (dihitung reaktif terhadap periode sebelumnya, aman dari pembagian nol saat dataset kosong).
- **Visualisasi Interaktif & Filter Global:**
  - *AreaChart* tren insiden harian, *BarChart* distribusi per layanan, halaman **Analitik SLA**, serta filter global Rentang Waktu (`7 Hari`, `30 Hari`, `Semua Waktu`) dan Layanan.
- **Topologi Layanan 3D Realtime (8 Kategori):**
  - Visualisasi kota isometrik 3D beranimasi (`API Gateway` sebagai pusat dikelilingi `Keamanan`, `Autentikasi`, `Basis Data`, `Aplikasi Web`, `Jaringan`, `Pembayaran`, dan `Infrastruktur`) dengan partikel aliran data bergerak dan latar otomatis **Malaikat** (stabil) ↔ **Hantu** (saat > 1 alert `Kritis` aktif).
- **Notifikasi Real-Time & Link 1-Klik ke Grafana:**
  - Bunyi peringatan Web Audio & pop-up Browser Notification saat alert masuk, plus tombol **Buka di Grafana** langsung dari detail insiden.
- **Audit Trail & Manajemen User:**
  - Riwayat perubahan insiden otomatis (*PostgreSQL trigger*) + catatan progres tim, serta panel **Manajemen Pengguna & Role** (`Admin` / `Viewer`) langsung di Pengaturan.
- **CRUD Lengkap & Realtime Sync:**
  - Tambah, ubah, hapus, dan lihat detail insiden (termasuk metadata asli dari Grafana seperti `alertname`, `instance`, `severity`). Alert baru dari Grafana otomatis muncul di dashboard tanpa reload.
- **Import & Export CSV (RFC 4180):**
  - **Export CSV** sesuai filter aktif dengan nama berkas bertanggal.
  - **Import CSV Massal** (khusus `admin`) dengan pratinjau baris valid, daftar error per nomor baris, dan tombol unduh template CSV kosong.
- **Keamanan Produksi (Auth + RBAC + RLS):**
  - **Supabase Auth** (email/password) dengan Auth Guard penuh.
  - **Row Level Security (RLS)** di PostgreSQL dan **Role-Based UI**:
    - `admin`: akses penuh (CRUD, Import CSV, Sinkronisasi Grafana).
    - `viewer`: akses hanya-baca (KPI, grafik, tabel, filter, detail, dan Export CSV).
  - **Hardened Grafana Endpoint:** verifikasi secret *constant-time* untuk Mode Webhook, verifikasi JWT + role `admin` untuk Mode Pull Sync, pembatasan CORS (`ALLOWED_ORIGIN`), dan validasi skema payload.
- **Sistem Desain Quiet Luxury SaaS:**
  - Mendukung **Dark Mode & Light Mode** persisten, tipografi `Inter` + `JetBrains Mono` (`tabular-nums`), dan desain responsif desktop/mobile.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Recharts, Lucide React
- **Backend & Database:** Supabase PostgreSQL, Supabase Auth, Supabase Realtime, Supabase Edge Functions (Deno)
- **Observability:** Prometheus & Grafana Unified Alerting

---

## Struktur Proyek

```text
opspulse/
├── grafana/
│   ├── opspulse-monitoring-dashboard.json   # Dashboard Grafana 32 panel aktif
│   └── opspulse-alert-rules.yaml            # Referensi Alert Rules terpetakan ke OpsPulse
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql           # Skema incidents, grafana_sync_logs, index, Realtime
│   │   └── 002_security_rls.sql             # user_profiles, trigger viewer, is_admin(), RLS & GRANT
│   └── functions/
│       └── grafana-ingest/                  # Edge Function dual-mode (Webhook Push & Pull API)
├── src/
│   ├── domain/                              # Skema, agregasi KPI/grafik, filter/sort, validator
│   ├── infrastructure/                      # Supabase client, repository, mapper, CSV import/export
│   ├── hooks/                               # Auth session, async dashboard store, Realtime, toast, tema
│   ├── components/                          # Layout, KPI, charts, table, modals, views, auth
│   └── styles/tokens.css                    # Token warna Quiet Luxury SaaS (Dark & Light)
├── .env.example                             # Template environment variables
├── DEPLOYMENT.md                            # Panduan lengkap deploy produksi
└── package.json
```

---

## Menjalankan Secara Lokal

### 1. Instalasi dependensi
```bash
npm install
```

### 2. Konfigurasi environment
Salin `.env.example` menjadi `.env` dan isi kredensial publik Supabase Anda:
```bash
cp .env.example .env
```
```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable-or-anon-key>
```

### 3. Jalankan migrasi database & buat akun Admin
Jalankan `supabase/migrations/001_initial_schema.sql` dan `supabase/migrations/002_security_rls.sql` di **Supabase SQL Editor** (atau via `supabase db push`), buat user di **Authentication → Users**, lalu promosikan menjadi `admin`:
```sql
update public.user_profiles
set role = 'admin', full_name = 'Admin OpsPulse'
where id = (select id from auth.users where email = 'admin@perusahaan.id' limit 1);
```

### 4. Jalankan server development
```bash
npm run dev
```
Buka `http://localhost:5173/` di browser Anda.

---

## Integrasi Grafana & Deployment Produksi

- **Import Dashboard Grafana (32 Panel):** di Grafana buka **Dashboards → New → Import**, unggah `grafana/opspulse-monitoring-dashboard.json`, lalu pilih datasource Prometheus Anda.
- **Panduan Deploy Lengkap** (Supabase CLI, Edge Function secrets, Grafana Webhook Contact Point, dan Vercel): lihat [DEPLOYMENT.md](./DEPLOYMENT.md).

---

## Scripts

- `npm run dev` — Menjalankan Vite development server
- `npm run typecheck` — Pemeriksaan TypeScript ketat (`tsc --noEmit`)
- `npm run build` — Build produksi (`tsc --noEmit && vite build`)
- `npm run preview` — Pratinjau hasil build produksi
