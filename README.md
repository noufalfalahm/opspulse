<div align="center">

# OpsPulse

**IT Operations, Real-Time Incident Command & 3D Service Topology Dashboard**

[![React](https://img.shields.io/badge/React-19-20232a?style=flat-square&logo=react&logoColor=61dafb)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-1d4ed8?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-0f172a?style=flat-square&logo=tailwindcss&logoColor=38bdf8)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres_%7C_Realtime_%7C_Edge-18181b?style=flat-square&logo=supabase&logoColor=3ecf8e)](https://supabase.com)
[![Grafana](https://img.shields.io/badge/Grafana_+_Prometheus-Unified_Alerting-18181b?style=flat-square&logo=grafana&logoColor=f46800)](https://grafana.com)
[![Vitest](https://img.shields.io/badge/Tests-Vitest_Passing-15803d?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev)

*Platform pemantauan insiden operasional IT berbasis real-time yang menghubungkan **Prometheus, Blackbox Exporter, dan Grafana Alerting** langsung ke **Supabase** dan antarmuka **Topologi Layanan 3D** bergaya Quiet Luxury SaaS.*

</div>

---

## Ringkasan Eksekutif

**OpsPulse** dirancang untuk tim operasional IT / NOC / SRE agar dapat memantau kesehatan infrastruktur maupun puluhan website secara bersamaan dalam satu layar komando:

- **Sinkronisasi 2-Arah Otomatis dengan Grafana:** alert `firing` langsung muncul real-time; begitu metrik kembali normal (`resolved`), status di OpsPulse **otomatis berubah menjadi `Selesai`** tanpa intervensi manual.
- **Topologi Layanan 3D Interaktif:** visualisasi 8 layanan inti (`API Gateway` di pusat) terkunci pas 1 layar penuh, lengkap dengan cincin radar, lonceng notifikasi menyala, *hover telemetry*, *search bar* insiden, dan **Mode Layar Penuh (TV/NOC)**.
- **Asisten Insiden Read-Only (Human-in-the-Loop):** memadukan **Instant Runbook Offline (0 ms)** dan **AI Incident Copilot (Gemini API di Edge Function)** yang menjelaskan akar masalah & perintah cek aman tanpa pernah mengeksekusi server secara otomatis.
- **Kolaborasi 1 Grup Tanpa Bentrok:** sistem **Klaim 1-Klik (`Tangani saya`)** yang terkunci 1 orang per insiden, tombol **Lepas Insiden** khusus Admin, **Audit Trail** otomatis, dan **Auto-Close 14 Hari + Log CSV**.

---

## Arsitektur Sistem (End-to-End)

```text
Prometheus + Node Exporter + Blackbox Exporter (50 Websites)
                            │
                            ▼
        Grafana (32+ Panels + Unified Alert Rules)
                            │  Webhook POST: firing & resolved
                            │  (constant-time secret / Bearer auth)
                            ▼
          Supabase Edge Function (grafana-ingest)
                            │  Schema Validation · Deduplicated Upsert
                            │  Auto-Resolve Sync (Firing ⇄ Selesai)
                            ▼
   Supabase PostgreSQL (incidents · incident_activity_logs ·
                        incident_autoclose_logs · user_profiles)
              │                                    ▲
              │ Realtime (postgres_changes)        │ Read-Only AI Diagnosis
              ▼                                    │ (JWT Auth · Gemini API)
   OpsPulse Dashboard (React 19 + Vite 6) ─────────┴──► Edge Function (incident-advisor)
```

---

## Fitur Utama

| Modul | Kapabilitas |
| :--- | :--- |
| **KPI & Analitik SLA** | 4 KPI dinamis (*Total Insiden*, *Insiden Aktif*, *Rata-rata MTTR*, *Kepatuhan SLA*), *AreaChart* tren harian, *BarChart* 8 layanan, dan filter global (`7 Hari`, `30 Hari`, `Semua Waktu`). |
| **Topologi Layanan 3D** | 8 menara isometrik beranimasi (`API Gateway`, `Keamanan`, `Autentikasi`, `Basis Data`, `Aplikasi Web`, `Jaringan`, `Pembayaran`, `Infrastruktur`), *Telemetry Strip*, *Hover Tooltip*, mode **Sorot bermasalah**, **Mode Layar Penuh**, serta panel kanan dengan **Search Bar & filter `Aktif`** yang dapat digulir terpisah. |
| **Notifikasi & Tab Live** | Favicon brand dinamis dengan titik notifikasi merah/amber + jumlah alert di judul tab browser (`(N) FIRING — OpsPulse`), badge lonceng di sidebar **Topologi 3D**, bunyi Web Audio, Browser Notification, toast pemulihan otomatis, dan tombol **1-klik Buka di Grafana**. |
| **Asisten Insiden (Read-Only)** | **Instant Runbook (0 ms)** untuk CPU, RAM/OOM, Disk, Target Down, Database, HTTP 5xx, & Keamanan/SSL dengan perintah `read-only` siap salin, plus tombol **Analisis AI & Tanya AI (Gemini)** dan simpan panduan ke Audit Trail. |
| **Kolaborasi Tim & Audit** | **Klaim 1-Klik (`Tangani saya`)** terkunci 1 orang (`Investigasi`), tombol **Lepas insiden** & **Ambil alih** khusus Admin, Audit Trail otomatis (*PostgreSQL trigger*), serta panel **Manajemen Pengguna & Role**. |
| **Auto-Close & CSV** | Penutupan otomatis insiden lama (default **14 hari**, dapat dikustomisasi & opsional mencakup `Terbuka/Investigasi`) dengan **Log Eksekusi CSV**, ditambah **Export CSV** & **Import CSV Massal** (RFC 4180). |
| **Paket 50 Websites** | Siap pakai di `grafana/website-monitor/`: dashboard Grafana 14 panel + konfigurasi Blackbox Exporter untuk memantau **Uptime, HTTP Code, Latency, dan sisa masa berlaku SSL** 50 website sekaligus. |

---

## Matriks Hak Akses & Keamanan (RBAC + RLS)

Seluruh kontrol akses ditegakkan pada **dua lapis**: antarmuka (*Role-Based UI*) dan database (**PostgreSQL Row Level Security** + fungsi `SECURITY DEFINER` terbatas).

| Fitur / Aksi | `Admin` | `Viewer` (Anggota Grup) |
| :--- | :---: | :---: |
| Pantau Dashboard, Topologi 3D, Analitik & Export CSV | Ya | Ya |
| Baca Instant Runbook & Tanya Asisten AI (Read-Only) | Ya | Ya |
| Klaim insiden `Terbuka` (`Tangani saya` — terkunci 1 orang) | Ya | Ya |
| Lepas insiden (`Release`) & Ambil alih dari anggota lain | Ya | Tidak |
| Tambah / Ubah / Hapus Insiden & Import CSV Massal | Ya | Tidak |
| Atur Auto-Close 14 Hari, Sinkronisasi Grafana & Manajemen Role | Ya | Tidak |

> [!NOTE]
> **Keamanan Produksi:** Tidak ada kredensial rahasia di sisi frontend (hanya `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`). Endpoint `grafana-ingest` dilindungi verifikasi secret *constant-time* + pembatasan CORS (`ALLOWED_ORIGIN`), sedangkan `incident-advisor` dilindungi JWT Supabase + `GEMINI_API_KEY` khusus di server.

---

## Tech Stack

- **Frontend:** React 19, TypeScript (Strict), Vite 6, Tailwind CSS v4, Recharts, Lucide React
- **Backend & Database:** Supabase PostgreSQL (RLS + RPC), Supabase Auth, Supabase Realtime, Edge Functions (Deno)
- **AI & Observability:** Gemini API (`@google/genai`, *advisory-only*), Prometheus, Blackbox Exporter, Grafana Unified Alerting
- **Testing:** Vitest

---

## Struktur Proyek

```text
opspulse/
├── public/
│   └── favicon.svg                          # Ikon brand OpsPulse
├── grafana/
│   ├── opspulse-monitoring-dashboard.json   # Dashboard Grafana 32 panel aktif
│   ├── opspulse-stress-test-dashboard.json  # Dashboard simulasi alert multi-layanan
│   ├── opspulse-alert-rules.yaml            # Referensi Alert Rules OpsPulse
│   ├── website-monitor/                     # Paket 50 Websites (Dashboard, Blackbox, Targets JSON)
│   └── provisioning/                        # Provisioning contact points, policies & dashboards
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql           # Tabel incidents, sync logs, index & Realtime
│   │   ├── 002_security_rls.sql             # user_profiles, is_admin(), RLS & GRANT
│   │   ├── 003_enterprise_upgrades.sql      # Audit trail & RPC agregasi KPI server-side
│   │   ├── 004_multipurpose_categories.sql  # Ekspansi 8 kategori layanan serbaguna
│   │   └── 005_team_claim_and_autoclose.sql # RPC klaim 1 orang, lepas Admin & Auto-Close Log CSV
│   └── functions/
│       ├── grafana-ingest/                  # Edge Function Webhook Push & Pull Sync Grafana
│       └── incident-advisor/                # Edge Function AI Incident Advisor (Read-Only)
├── src/
│   ├── domain/                              # Skema, agregasi KPI/grafik, query engine, Instant Runbook
│   ├── infrastructure/                      # Supabase client, repository, notifier, CSV import/export
│   ├── hooks/                               # Auth, store, Realtime, live tab favicon, toast, tema
│   ├── components/                          # Layout, KPI, charts, 3D topology, table, modals, views
│   ├── __tests__/                           # Unit tests Vitest (KPI, CSV, Query Engine, Runbook)
│   └── styles/tokens.css                    # Design tokens Quiet Luxury SaaS (Dark & Light)
├── .env.example                             # Template environment variables
├── DEPLOYMENT.md                            # Panduan lengkap deploy produksi (Supabase + Vercel)
└── package.json
```

---

## Quick Start (Pengembangan Lokal)

### 1. Instalasi & Environment
```bash
npm install
cp .env.example .env
```
Isi kredensial publik proyek Supabase Anda di `.env`:
```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable-or-anon-key>
```

### 2. Migrasi Database & Akun Admin
Jalankan seluruh file di `supabase/migrations/` secara berurutan (**`001` hingga `005`**) di **Supabase SQL Editor**, buat akun di **Authentication → Users**, lalu promosikan menjadi `admin`:
```sql
update public.user_profiles
set role = 'admin', full_name = 'Admin OpsPulse'
where id = (select id from auth.users where email = 'admin@perusahaan.id' limit 1);
```

### 3. Jalankan Aplikasi
```bash
npm run dev
```
Akses aplikasi pada `http://localhost:5173/`.

---

## Integrasi Grafana & Deployment Produksi

- **Dashboard Infrastruktur (32 Panel):** impor `grafana/opspulse-monitoring-dashboard.json` di Grafana.
- **Monitoring 50 Website:** gunakan paket `grafana/website-monitor/` (`opspulse-50-websites-dashboard.json`, `websites-50.json`, dan `blackbox.yml`).
- **Auto-Resolve Instan:** pada Grafana **Notification policies → Default policy**, atur `Group wait = 10s` dan `Group interval = 15s` agar pemulihan status langsung masuk dalam hitungan detik.
- **Deploy Produksi Lengkap** (Supabase Edge Functions, Secrets, Grafana Webhook, & Vercel): lihat [DEPLOYMENT.md](./DEPLOYMENT.md).

---

## Perintah Tersedia

| Perintah | Deskripsi |
| :--- | :--- |
| `npm run dev` | Menjalankan Vite development server (`http://localhost:5173`) |
| `npm run typecheck` | Pemeriksaan TypeScript ketat (`tsc --noEmit`) |
| `npm test` | Menjalankan seluruh unit tests Vitest |
| `npm run build` | Build produksi (`tsc --noEmit && vite build`) |
| `npm run preview` | Pratinjau hasil build produksi secara lokal |
