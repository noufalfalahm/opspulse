import type { IncidentRecord, IncidentService } from './incidentSchema';

export interface DiagnosticCommand {
  label: string;
  command: string;
  risk: 'read-only' | 'caution';
}

export interface IncidentAdvice {
  source: 'runbook' | 'ai';
  model?: string;
  safetyMode: 'advisory-only';
  headline: string;
  explanation: string;
  businessImpact: string;
  rootCauses: string[];
  actionSteps: string[];
  diagnosticCommands: DiagnosticCommand[];
  followUpAnswer?: string;
}

interface RunbookTemplate {
  pattern: RegExp;
  headline: string;
  explanation: (ctx: { title: string; service: IncidentService; instance: string }) => string;
  businessImpact: string;
  rootCauses: string[];
  actionSteps: string[];
  diagnosticCommands: DiagnosticCommand[];
}

const RUNBOOK_TEMPLATES: RunbookTemplate[] = [
  {
    pattern: /\b(cpu|processor|load\s*average|core|throttl)/i,
    headline: 'Lonjakan Beban CPU Server',
    explanation: ({ service, instance }) =>
      `Penggunaan CPU pada layanan ${service} (host ${instance}) melewati ambang batas normal sehingga antrean proses mulai menumpuk.`,
    businessImpact:
      'Respon aplikasi melambat, permintaan API berisiko timeout, dan container lain pada host yang sama ikut terdampak.',
    rootCauses: [
      'Lonjakan trafik mendadak atau loop tak terbatas pada proses aplikasi/worker.',
      'Proses background berat (backup, kompresi, indexing, atau cron job) berjalan bersamaan.',
      'Batas CPU container terlalu ketat (CPU throttling) atau memory swapping memicu beban tinggi.',
    ],
    actionSteps: [
      'Verifikasi proses dengan konsumsi CPU tertinggi secara read-only sebelum mengambil tindakan.',
      'Cek apakah ada deployment baru, batch job, atau lonjakan request pada grafik Grafana dalam 15 menit terakhir.',
      'Jika berasal dari worker/container yang hang, koordinasikan restart terkontrol atau scale-out sementara setelah log disimpan.',
    ],
    diagnosticCommands: [
      { label: 'Lihat 10 proses CPU tertinggi (read-only)', command: 'ps aux --sort=-%cpu | head -n 11', risk: 'read-only' },
      { label: 'Cek penggunaan CPU & RAM container Docker', command: 'docker stats --no-stream', risk: 'read-only' },
      { label: 'Cek load average & uptime host', command: 'uptime && mpstat 1 3', risk: 'read-only' },
    ],
  },
  {
    pattern: /\b(ram|memori|memory|oom|swap|heap)/i,
    headline: 'Tekanan Memori (RAM) / Risiko OOM',
    explanation: ({ service, instance }) =>
      `Kapasitas RAM tersedia pada ${service} (host ${instance}) menipis sehingga sistem berisiko memicu OOM Killer.`,
    businessImpact:
      'Proses aplikasi atau database dapat dihentikan paksa oleh kernel dan menyebabkan gangguan layanan mendadak.',
    rootCauses: [
      'Kebocoran memori (memory leak) pada layanan aplikasi atau cache in-memory tanpa batas ukuran.',
      'Lonjakan koneksi konkuren atau query besar yang memuat dataset penuh ke RAM.',
      'Batas memory limit container belum disesuaikan dengan beban kerja aktual.',
    ],
    actionSteps: [
      'Identifikasi proses atau container dengan konsumsi memori terbesar dan periksa tren kenaikannya di Grafana.',
      'Periksa log kernel untuk memastikan apakah sudah terjadi OOM Killer baru-baru ini.',
      'Ambil snapshot/log sebelum melakukan restart terjadwal atau menaikkan batas memori secara terukur.',
    ],
    diagnosticCommands: [
      { label: 'Cek sisa RAM & swap (read-only)', command: 'free -h', risk: 'read-only' },
      { label: 'Urutkan proses berdasarkan pemakaian RAM', command: 'ps aux --sort=-%mem | head -n 11', risk: 'read-only' },
      { label: 'Cek riwayat OOM pada log kernel', command: 'dmesg -T | grep -i -E "oom|killed process" | tail -n 10', risk: 'read-only' },
    ],
  },
  {
    pattern: /\b(disk|storage|filesystem|inode|volume|space|penyimpanan)/i,
    headline: 'Kapasitas Penyimpanan (Disk) Menipis',
    explanation: ({ service, instance }) =>
      `Ruang disk atau inode pada ${service} (host ${instance}) mendekati penuh dan dapat menghambat operasi tulis.`,
    businessImpact:
      'Database gagal menulis transaksi, file log berhenti tercatat, dan container dapat gagal restart.',
    rootCauses: [
      'File log aplikasi, Docker json-file log, atau WAL database menumpuk tanpa rotasi.',
      'Sisa image/container Docker lama atau file sementara (tmp/backup) belum dibersihkan.',
      'Lonjakan penyimpanan data pengguna lebih cepat dari proyeksi kapasitas.',
    ],
    actionSteps: [
      'Periksa partisi mana yang penuh beserta penggunaan inode-nya.',
      'Cari direktori dan file berukuran paling besar (biasanya di /var/log atau direktori volume Docker).',
      'Lakukan arsip/rotasi log secara terkontrol dan hindari menghapus file aktif database secara langsung.',
    ],
    diagnosticCommands: [
      { label: 'Cek kapasitas disk & inode semua partisi', command: 'df -h && df -i', risk: 'read-only' },
      { label: 'Cari direktori terbesar di /var', command: 'du -sh /var/* 2>/dev/null | sort -hr | head -n 10', risk: 'read-only' },
      { label: 'Cek pemakaian ruang Docker', command: 'docker system df', risk: 'read-only' },
    ],
  },
  {
    pattern: /\b(down|unreachable|offline|target|up\s*==\s*0|heartbeat|mati)/i,
    headline: 'Layanan atau Host Tidak Dapat Dijangkau',
    explanation: ({ service, instance }) =>
      `Target monitoring untuk ${service} (${instance}) berhenti merespons scrape Prometheus/healthcheck.`,
    businessImpact:
      'Layanan berpotensi tidak dapat diakses pengguna atau data telemetri pemantauan terputus.',
    rootCauses: [
      'Container/daemon berhenti, crash berulang, atau sedang mengalami restart.',
      'Gangguan jaringan internal, firewall memblokir port exporter, atau host sedang reboot.',
      'Proses kehabisan resource (CPU/RAM) sehingga gagal menjawab healthcheck tepat waktu.',
    ],
    actionSteps: [
      'Periksa status container atau systemd service pada host terkait.',
      'Baca 50 baris log terakhir untuk menemukan pesan error tepat sebelum layanan berhenti.',
      'Verifikasi konektivitas port internal dari server Prometheus/Grafana ke target.',
    ],
    diagnosticCommands: [
      { label: 'Cek status semua container termasuk yang berhenti', command: 'docker ps -a', risk: 'read-only' },
      { label: 'Cek status service systemd yang gagal', command: 'systemctl --failed', risk: 'read-only' },
      { label: 'Cek port listening aktif pada host', command: 'ss -tulpn', risk: 'read-only' },
    ],
  },
  {
    pattern: /\b(db|database|basis\s*data|postgres|mysql|redis|pool|query|deadlock|replica)/i,
    headline: 'Gangguan Performa atau Koneksi Basis Data',
    explanation: ({ service, instance }) =>
      `Terdeteksi anomali pada ${service} (${instance}), biasanya berupa antrean koneksi penuh, query lambat, atau lock contention.`,
    businessImpact:
      'Transaksi aplikasi melambat atau gagal menyimpan data, berdampak langsung pada alur utama pengguna.',
    rootCauses: [
      'Lonjakan koneksi aktif mendekati batas max_connections atau connection pool tidak dilepas.',
      'Query tanpa indeks optimal atau lock/deadlock menahan transaksi lain.',
      'Lonjakan I/O disk akibat autovacuum, checkpoint, atau backup bersamaan.',
    ],
    actionSteps: [
      'Periksa jumlah koneksi aktif, idle-in-transaction, dan daftar query yang berjalan paling lama.',
      'Cek apakah ada lock blocking antar transaksi sebelum memutus sesi apa pun.',
      'Evaluasi query plan atau koordinasikan penyesuaian pool dengan tim backend.',
    ],
    diagnosticCommands: [
      { label: 'Cek query aktif > 5 detik di PostgreSQL (read-only)', command: "psql -c \"SELECT pid, state, now() - query_start AS duration, left(query, 80) FROM pg_stat_activity WHERE state <> 'idle' ORDER BY duration DESC LIMIT 10;\"", risk: 'read-only' },
      { label: 'Cek ringkasan koneksi per status', command: "psql -c \"SELECT state, count(*) FROM pg_stat_activity GROUP BY state;\"", risk: 'read-only' },
    ],
  },
  {
    pattern: /\b(5xx|500|502|503|504|latency|latensi|timeout|error\s*rate|gateway|http)/i,
    headline: 'Kenaikan Error HTTP / Latensi API',
    explanation: ({ service, instance }) =>
      `Endpoint pada ${service} (${instance}) mencatat peningkatan error 5xx atau waktu respons di atas batas SLA.`,
    businessImpact:
      'Pengguna mengalami halaman gagal muat, transaksi tertunda, atau error saat memanggil API.',
    rootCauses: [
      'Layanan upstream/backend atau database sedang lambat sehingga gateway memutus koneksi (502/504).',
      'Rilis kode/konfigurasi terbaru memicu exception yang belum tertangani.',
      'Lonjakan trafik melebihi kapasitas worker atau rate limit upstream tercapai.',
    ],
    actionSteps: [
      'Periksa log error reverse proxy/API Gateway untuk membedakan error 500 (aplikasi) vs 502/504 (upstream).',
      'Korelasikan waktu mulai insiden dengan riwayat deployment terakhir.',
      'Siapkan rollback terkontrol bersama tim jika error berasal dari rilis terbaru.',
    ],
    diagnosticCommands: [
      { label: 'Cek 50 baris log terakhir container gateway/app', command: 'docker logs --tail 50 <nama-container>', risk: 'read-only' },
      { label: 'Uji waktu respons endpoint healthcheck', command: 'curl -sS -o /dev/null -w "HTTP %{http_code} | Total %{time_total}s\\n" http://localhost:3000/api/health', risk: 'read-only' },
    ],
  },
  {
    pattern: /\b(auth|login|jwt|oauth|ssl|tls|cert|ddos|waf|brute|keamanan|security|401|403)/i,
    headline: 'Anomali Keamanan atau Autentikasi',
    explanation: ({ service, instance }) =>
      `Sistem mendeteksi anomali autentikasi, sertifikat, atau pola akses mencurigakan pada ${service} (${instance}).`,
    businessImpact:
      'Pengguna sah berisiko gagal login atau layanan menghadapi upaya penyalahgunaan akses.',
    rootCauses: [
      'Percobaan login berulang / brute-force atau trafik bot tidak wajar.',
      'Sertifikat TLS/SSL mendekati kedaluwarsa atau konfigurasi secret/JWT tidak sinkron.',
      'Aturan firewall/WAF atau CORS menolak permintaan klien secara keliru.',
    ],
    actionSteps: [
      'Tinjau pola IP sumber, status kode (401/403/429), dan endpoint yang paling sering diakses.',
      'Verifikasi masa berlaku sertifikat SSL/TLS dan sinkronisasi waktu server (NTP).',
      'Terapkan rate limiting atau blokir IP secara terverifikasi jika terbukti serangan otomatis.',
    ],
    diagnosticCommands: [
      { label: 'Cek masa berlaku sertifikat TLS (read-only)', command: 'echo | openssl s_client -servername example.com -connect example.com:443 2>/dev/null | openssl x509 -noout -dates', risk: 'read-only' },
      { label: 'Cek sinkronisasi jam sistem (NTP)', command: 'timedatectl status', risk: 'read-only' },
    ],
  },
];

const extractInstance = (incident: IncidentRecord): string => {
  const raw = incident.rawMetadata;
  if (raw && typeof raw.instance === 'string' && raw.instance.trim()) {
    return raw.instance.trim();
  }
  return 'tidak tercantum';
};

export const buildInstantRunbook = (incident: IncidentRecord): IncidentAdvice => {
  const instance = extractInstance(incident);
  const alertname =
    incident.rawMetadata && typeof incident.rawMetadata.alertname === 'string'
      ? incident.rawMetadata.alertname
      : '';
  const corpus = `${incident.title} ${incident.summary} ${incident.service} ${alertname}`;

  const matched = RUNBOOK_TEMPLATES.find((template) => template.pattern.test(corpus));
  if (matched) {
    return {
      source: 'runbook',
      safetyMode: 'advisory-only',
      headline: matched.headline,
      explanation: matched.explanation({
        title: incident.title,
        service: incident.service,
        instance,
      }),
      businessImpact: matched.businessImpact,
      rootCauses: matched.rootCauses,
      actionSteps: matched.actionSteps,
      diagnosticCommands: matched.diagnosticCommands,
    };
  }

  return {
    source: 'runbook',
    safetyMode: 'advisory-only',
    headline: `Investigasi Terarah — ${incident.service}`,
    explanation: `Insiden "${incident.title}" berprioritas ${incident.priority} terdeteksi pada layanan ${incident.service} (host ${instance}).`,
    businessImpact:
      incident.priority === 'Kritis'
        ? 'Berpotensi mengganggu ketersediaan layanan utama dan melewati target SLA bila tidak segera ditangani.'
        : 'Berpotensi menurunkan kestabilan layanan jika kondisi terus berlanjut.',
    rootCauses: [
      'Perubahan konfigurasi atau rilis aplikasi terbaru pada layanan terkait.',
      'Lonjakan beban kerja atau ketergantungan pada layanan upstream/database.',
      'Keterbatasan resource host (CPU, RAM, disk, atau jaringan).',
    ],
    actionSteps: [
      'Buka grafik metrik terkait di Grafana pada rentang 30 menit sebelum insiden muncul.',
      'Periksa log layanan secara read-only untuk menemukan pesan error utama.',
      'Catat temuan awal di Audit Trail insiden dan eskalasi ke penanggung jawab bila melewati separuh batas SLA.',
    ],
    diagnosticCommands: [
      { label: 'Cek status container berjalan (read-only)', command: 'docker ps --format "table {{.Names}}\\t{{.Status}}\\t{{.Ports}}"', risk: 'read-only' },
      { label: 'Cek ringkasan resource sistem', command: 'uptime && free -h && df -h /', risk: 'read-only' },
    ],
  };
};
