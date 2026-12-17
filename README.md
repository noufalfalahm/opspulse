# OpsPulse — IT Operations & Incident Monitoring Dashboard

**OpsPulse** adalah aplikasi web dashboard monitoring insiden operasional IT (*production-grade*) yang dibangun menggunakan **React, TypeScript, Tailwind CSS, Recharts, dan Lucide**, terhubung penuh ke **Supabase (PostgreSQL, Auth, Realtime, Edge Functions)** dan terintegrasi langsung dengan **Prometheus + Grafana Alerting**.

![OpsPulse — Peta Topologi Layanan 3D](./docs/opspulse-topology-preview.jpg)

---

## Arsitektur Sistem (End-to-End)

```text
Prometheus (Metrics) ──► Grafana (32 Active Panels + Unified Alert Rules)
                                │
                                │  Webhook POST: firing & resolved
                                │  (constant-time secret / Bearer auth)
                                ▼
                  Supabase Edge Function (grafana-ingest)
                                │
                                │  Schema Validation + Deduplicated Upsert
                                │  + Auto-Resolve Sync (Firing ⇄ Selesai)
                                ▼
       Supabase PostgreSQL (incidents, incident_activity_logs,
                            incident_autoclose_logs, grafana_sync_logs, user_profiles)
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
  - *AreaChart* tren insiden harian, *BarChart* horizontal distribusi 8 layanan, halaman **Analitik SLA**, tombol filter cepat **Aktif saja**, serta filter global Rentang Waktu (`7 Hari`, `30 Hari`, `Semua Waktu`) dan Layanan.
- **Topologi Layanan 3D Realtime (8 Kategori):**
  - Visualisasi kota isometrik 3D minimalis beranimasi (`API Gateway` sebagai pusat dikelilingi `Keamanan`, `Autentikasi`, `Basis Data`, `Aplikasi Web`, `Jaringan`, `Pembayaran`, dan `Infrastruktur`) dengan partikel aliran data bergerak.
  - Dilengkapi **Telemetry Strip** (kesehatan node, alert aktif, SLA global), **Hover Tooltip** metrik per menara (Firing/Total, MTTR, SLA), mode **Sorot bermasalah**, **Mode Layar Penuh (Command Center / TV Mode)**, **viewport 1 layar terkunci** (hanya daftar alert panel kanan yang dapat digulir lengkap dengan **search bar instan & filter cepat `Aktif`**), **cincin radar + badge lonceng notifikasi menyala** di atap gedung yang sedang firing, serta **HUD notifikasi live** yang bisa diklik untuk langsung memfokuskan node bermasalah.
- **Asisten Insiden & Solusi (Read-Only / Human-in-the-Loop):**
  - **Instant Runbook Offline (0 ms):** langsung menjelaskan arti alert, dampak bisnis, kemungkinan akar masalah, langkah penanganan aman, serta perintah diagnostik *read-only* siap salin pada setiap detail insiden tanpa bergantung pada kuota API.
  - **AI Incident Copilot (Gemini API di Supabase Edge Function):** analisis mendalam & tanya-jawab lanjutan per insiden (`incident-advisor`), 100% *advisory-only* (tanpa eksekusi otomatis ke server) dan tombol **Simpan panduan ke catatan tim** langsung ke Audit Trail.
- **Sinkronisasi Otomatis & Auto-Resolve Grafana (Real-Time):**
  - Relasi langsung antara status di Grafana dan tampilan web: saat alert berstatus `firing`, insiden langsung muncul di OpsPulse; begitu metrik kembali normal (`resolved`) di Grafana, status di OpsPulse **otomatis berubah menjadi `Selesai` / Normal** dan firing langsung hilang tanpa perlu ubah manual.
- **Notifikasi Real-Time, Ikon Tab Dinamis & Link 1-Klik ke Grafana:**
  - **Live Browser Tab Indicator:** favicon brand OpsPulse otomatis menampilkan titik notifikasi merah/amber dan jumlah alert di judul tab browser (`(N) FIRING — OpsPulse`) saat ada alert menyala.
  - **Sidebar Live Badge:** indikator lonceng notifikasi berdenyut pada menu **Topologi 3D** saat ada alert aktif.
  - Bunyi peringatan Web Audio & pop-up Browser Notification saat alert masuk, toast pemulihan otomatis saat `resolved`, plus tombol **Buka di Grafana** langsung dari detail insiden.
- **Audit Trail, Klaim Tim 1-Klik & Auto-Close Log CSV:**
  - Riwayat perubahan insiden otomatis (*PostgreSQL trigger*) + catatan progres tim, serta panel **Manajemen Pengguna & Role** (`Admin` / `Viewer`) langsung di Pengaturan.
  - **Klaim Tim 1-Klik (`Tangani saya`):** semua anggota grup dapat mengklaim insiden `Terbuka` (terkunci 1 orang agar 4 anggota lain tidak bentrok), sementara **Admin** memiliki tombol khusus **Lepas insiden** & **Ambil alih**.
  - **Auto-Close 14 Hari + Log CSV:** menutup insiden lama secara otomatis (default 14 hari, dengan opsi menyertakan insiden `Terbuka/Investigasi`) lengkap dengan riwayat eksekusi yang bisa diunduh ke format CSV.
- **CRUD Lengkap & Realtime Sync:**
  - Tambah, ubah, hapus, dan lihat detail insiden (termasuk metadata asli dari Grafana seperti `alertname`, `instance`, `severity`, `resolvedAt`). Alert baru dan pemulihan dari Grafana otomatis tampil tanpa reload.
- **Import & Export CSV (RFC 4180):**
  - **Export CSV** sesuai filter aktif dengan nama berkas bertanggal.
  - **Import CSV Massal** (khusus `admin`) dengan pratinjau baris valid, daftar error per nomor baris, dan tombol unduh template CSV kosong.
- **Keamanan Produksi (Auth + RBAC + RLS):**
  - **Supabase Auth** (email/password) dengan Auth Guard penuh.
  - **Row Level Security (RLS)** di PostgreSQL dan **Role-Based UI**:
    - `admin`: akses penuh (CRUD, Import CSV, Sinkronisasi Grafana, Manajemen Role, Lepas/Ambil Alih Insiden, Auto-Close).
    - `viewer`: akses pantau + klaim 1-klik `Tangani saya` pada insiden `Terbuka` (terkunci 1 orang, tanpa hak edit/hapus data lain), lengkap dengan KPI, grafik, topologi, Instant Runbook, dan Export CSV.
  - **Hardened Grafana Endpoint:** verifikasi secret *constant-time* (`x-grafana-webhook-secret` / `Authorization: Bearer`) untuk Mode Webhook, verifikasi JWT + role `admin` untuk Mode Pull Sync, pembatasan CORS (`ALLOWED_ORIGIN`), dan validasi skema payload.
- **Sistem Desain Quiet Luxury SaaS:**
  - Mendukung **Dark Mode & Light Mode** persisten, tipografi `Inter` + `JetBrains Mono` (`tabular-nums`), ikon adaptif tema, dan desain responsif desktop/mobile.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Recharts, Lucide React
- **Testing:** Vitest
- **Backend & Database:** Supabase PostgreSQL, Supabase Auth, Supabase Realtime, Supabase Edge Functions (Deno)
- **Observability:** Prometheus & Grafana Unified Alerting

---

## Struktur Proyek

```text
opspulse/
├── public/
│   └── favicon.svg                          # Ikon brand OpsPulse
├── grafana/
│   ├── opspulse-monitoring-dashboard.json   # Dashboard Grafana 32 panel aktif
│   ├── opspulse-stress-test-dashboard.json  # Dashboard pengujian alert multi-layanan
│   ├── opspulse-alert-rules.yaml            # Referensi Alert Rules terpetakan ke OpsPulse
│   ├── website-monitor/                     # Paket Blackbox Exporter & Dashboard 50 Websites (Uptime, Latency, SSL)
│   └── provisioning/                        # Provisioning contact points, policies & dashboards
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql           # Skema incidents, grafana_sync_logs, index, Realtime
│   │   ├── 002_security_rls.sql             # user_profiles, trigger viewer, is_admin(), RLS & GRANT
│   │   ├── 003_enterprise_upgrades.sql      # Audit trail incident_activity_logs & RPC KPI server
│   │   ├── 004_multipurpose_categories.sql  # Ekspansi 8 kategori layanan serbaguna
│   │   └── 005_team_claim_and_autoclose.sql # RPC klaim 1 orang, lepas Admin & Auto-Close Log CSV
│   └── functions/
│       ├── grafana-ingest/                  # Edge Function dual-mode (Webhook Push & Pull API)
│       └── incident-advisor/                # Edge Function AI SRE Advisor (Read-Only, Gemini API)
├── src/
│   ├── domain/                              # Skema, agregasi KPI/grafik, filter/sort, validator
│   ├── infrastructure/                      # Supabase client, repository, notifier, CSV import/export
│   ├── hooks/                               # Auth session, dashboard store, Realtime, live tab, toast, tema
│   ├── components/                          # Layout, KPI, charts, 3D topology, table, modals, views, auth
│   ├── __tests__/                           # Unit tests Vitest (KPI, CSV importer, query engine, runbook advisor)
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
Jalankan seluruh file di `supabase/migrations/` secara berurutan (`001` hingga `005`) di **Supabase SQL Editor** (atau via `supabase db push`), buat user di **Authentication → Users**, lalu promosikan menjadi `admin`:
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
- **Monitoring 50 Website (Blackbox Exporter):** gunakan paket di `grafana/website-monitor/` (`opspulse-50-websites-dashboard.json`, `websites-50.json`, dan `blackbox.yml`) untuk memantau Uptime, HTTP Code, Latency, dan sisa SSL 50 website sekaligus.
- **Percepat Auto-Resolve:** di Grafana buka **Alerting → Notification policies → Default policy → Edit**, atur **Group wait** `10s` dan **Group interval** `15s` agar pemulihan status (`resolved`) langsung terkirim dalam hitungan detik.
- **Panduan Deploy Lengkap** (Supabase CLI, Edge Function secrets, Grafana Webhook Contact Point, dan Vercel): lihat [DEPLOYMENT.md](./DEPLOYMENT.md).

---

## Scripts

- `npm run dev` — Menjalankan Vite development server
- `npm run typecheck` — Pemeriksaan TypeScript ketat (`tsc --noEmit`)
- `npm test` — Menjalankan unit tests Vitest
- `npm run build` — Build produksi (`tsc --noEmit && vite build`)
- `npm run preview` — Pratinjau hasil build produksi
