# Panduan Deployment Produksi — OpsPulse (Supabase + Grafana)

Panduan ini mencakup langkah lengkap dari migrasi database PostgreSQL hingga deployment frontend dan integrasi Grafana Alerting pada lingkungan produksi.

---

## Prasyarat

- Akun dan proyek aktif di [Supabase](https://supabase.com/)
- [Supabase CLI](https://supabase.com/docs/guides/cli) terinstal (`supabase --version`)
- Node.js 20+ dan npm 10+
- Instansi Grafana (Grafana Cloud atau Self-Hosted) dengan akses **Alerting → Contact points** dan Service Account Token (untuk mode Pull Sync)
- Akun hosting frontend (misal: [Vercel](https://vercel.com/), Cloudflare Pages, atau Netlify)

---

## 1. Jalankan Migrasi SQL di Supabase

Masuk ke folder proyek, tautkan dengan proyek Supabase produksi, lalu dorong seluruh file migrasi (`001_initial_schema.sql` dan `002_security_rls.sql`):

```bash
cd opspulse
supabase login
supabase link --project-ref <PROJECT_REF_ANDA>
supabase db push
```

Verifikasi di **Supabase Dashboard → Database**:
- Tabel `public.incidents`, `public.grafana_sync_logs`, dan `public.user_profiles` telah terbentuk.
- Row Level Security (RLS) aktif pada ketiga tabel tersebut.
- Publikasi `supabase_realtime` menyertakan tabel `public.incidents`.

---

## 2. Atur Secrets Edge Function

Buat secret acak berentropi tinggi untuk verifikasi webhook Grafana (minimal 32 karakter acak), lalu simpan seluruh variabel rahasia pada server Supabase Edge Functions.

> **Penting:** Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY`, `GRAFANA_API_TOKEN`, atau `GRAFANA_WEBHOOK_SECRET` pada file `.env` frontend dengan prefix `VITE_`.

```bash
supabase secrets set \
  GRAFANA_URL="https://instansi-anda.grafana.net" \
  GRAFANA_API_TOKEN="glsa_token_service_account_grafana_anda" \
  GRAFANA_WEBHOOK_SECRET="ganti_dengan_secret_acak_minimal_32_karakter" \
  ALLOWED_ORIGIN="https://opspulse.domain-anda.com"
```

Catatan:
- `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` disuntikkan otomatis oleh runtime Supabase Edge Functions.
- Untuk mengizinkan lebih dari satu origin (misal produksi dan lokal), pisahkan dengan koma:
  `ALLOWED_ORIGIN="https://opspulse.domain-anda.com,http://localhost:5173"`

---

## 3. Deploy Edge Function `grafana-ingest`

Deploy fungsi dengan flag `--no-verify-jwt` agar webhook server-to-server dari Grafana tidak ditolak oleh gateway JWT Supabase. Keamanan tetap ditegakkan secara ketat di dalam fungsi:
- **Mode Webhook (Push):** Memverifikasi header `x-grafana-webhook-secret` dengan perbandingan *constant-time* (SHA-256 + XOR).
- **Mode Pull Sync:** Memverifikasi `Authorization: Bearer <user_jwt>` melalui `supabase.auth.getUser()` dan memastikan role pemanggil adalah `admin`.

```bash
supabase functions deploy grafana-ingest --no-verify-jwt
```

URL endpoint produksi fungsi Anda adalah:
```text
https://<PROJECT_REF_ANDA>.supabase.co/functions/v1/grafana-ingest
```

---

## 4. Buat & Tetapkan User Pertama sebagai `admin`

1. Buka **Supabase Dashboard → Authentication → Users → Add user** (buat akun email + password untuk administrator pertama).
2. Trigger `on_auth_user_created` otomatis membuat baris di `public.user_profiles` dengan role awal `viewer`.
3. Buka **Supabase Dashboard → SQL Editor** dan jalankan query berikut untuk mempromosikan akun tersebut menjadi `admin`:

```sql
update public.user_profiles
set role = 'admin',
    full_name = 'Nama Administrator'
where id = (
  select id
  from auth.users
  where email = 'admin@perusahaan.id'
  limit 1
);
```

Verifikasi hasilnya:

```sql
select u.email, p.full_name, p.role
from public.user_profiles p
join auth.users u on u.id = p.id;
```

---

## 5. Konfigurasi Contact Point Webhook di Grafana

1. Masuk ke Grafana → **Alerting** → **Contact points** → **Add contact point**.
2. Isi konfigurasi berikut:
   - **Name:** `OpsPulse Supabase Webhook`
   - **Integration:** `Webhook`
   - **URL:** `https://<PROJECT_REF_ANDA>.supabase.co/functions/v1/grafana-ingest`
   - **HTTP Method:** `POST`
   - **HTTP Headers** (klik **Add header**):
     - **Key:** `x-grafana-webhook-secret`
     - **Value:** `<nilai GRAFANA_WEBHOOK_SECRET yang sama dengan langkah 2>`
3. Klik **Test** untuk mengirim alert percobaan, lalu simpan Contact Point dan hubungkan pada **Notification policies** Anda.

Contoh uji manual melalui `curl`:

```bash
curl -X POST "https://<PROJECT_REF_ANDA>.supabase.co/functions/v1/grafana-ingest" \
  -H "Content-Type: application/json" \
  -H "x-grafana-webhook-secret: <GRAFANA_WEBHOOK_SECRET>" \
  -d '{
    "status": "firing",
    "alerts": [
      {
        "status": "firing",
        "fingerprint": "smoke-test-alert-001",
        "startsAt": "2026-12-11T08:00:00Z",
        "labels": {
          "alertname": "HighLatencyCheckoutAPI",
          "service": "API Gateway",
          "severity": "critical",
          "instance": "gateway-jkt-01"
        },
        "annotations": {
          "summary": "Latensi P95 API Gateway melewati 1.5 detik",
          "description": "Terdeteksi lonjakan latensi pada node ingress wilayah Jakarta."
        }
      }
    ]
  }'
```

Data akan langsung masuk ke `public.incidents` (deduplikasi via `external_id`), tercatat di `public.grafana_sync_logs`, dan tampil secara otomatis di dashboard melalui Supabase Realtime.

---

## 6. Deploy Frontend & Environment Variables (Vercel / Hosting)

1. Push repositori ke GitHub/GitLab/Bitbucket, lalu impor proyek di **Vercel** (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
2. Tambahkan **hanya** 2 Environment Variables publik berikut di **Project Settings → Environment Variables**:
   - `VITE_SUPABASE_URL` = `https://<PROJECT_REF_ANDA>.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `<Anon / Publishable Key dari Supabase Project Settings → API>`
3. Jalankan deploy, lalu pastikan nilai `ALLOWED_ORIGIN` pada secrets Supabase Edge Function (langkah 2) sudah mencantumkan domain final Vercel Anda (misal `https://opspulse.vercel.app`).

---

## Checklist Verifikasi Pasca-Deploy

- [ ] Akses URL aplikasi tanpa login menampilkan halaman **Masuk ke OpsPulse** (bukan data dashboard).
- [ ] Login sebagai `viewer`: KPI, grafik, tabel, filter, dan **Export CSV** berfungsi, sementara seluruh kontrol tulis (`Tambah insiden`, `Edit`, `Hapus`, `Import CSV`, `Tarik Data Grafana Sekarang`) tidak ditampilkan.
- [ ] Login sebagai `admin`: modal **Import CSV** di Manajemen Data memvalidasi pratinjau baris dan berhasil menyimpan ke Supabase.
- [ ] Klik **Tarik Data Grafana Sekarang** di halaman Pengaturan memperbarui log di `grafana_sync_logs`.
- [ ] Alert webhook dari Grafana langsung muncul di dashboard tanpa reload halaman.
