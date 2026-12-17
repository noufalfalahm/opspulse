import { Type } from 'npm:@google/genai';
import type { ValidatedAdvisorRequest } from './advisorSecurity.ts';

export const ADVISOR_SYSTEM_INSTRUCTION = [
  'Anda adalah OpsPulse SRE Incident Advisor (mode READ-ONLY & HUMAN-IN-THE-LOOP).',
  'Tugas Anda: menjelaskan arti alert/insiden secara jelas dalam Bahasa Indonesia, menganalisis kemungkinan akar masalah, dan memberi langkah penanganan serta perintah diagnostik yang AMAN.',
  'ATURAN KESELAMATAN WAJIB:',
  '1. Anda TIDAK memiliki akses eksekusi ke server dan TIDAK BOLEH mengklaim telah menjalankan tindakan apa pun.',
  '2. Utamakan perintah diagnostik read-only (seperti ps, top, free -h, df -h, docker stats, docker logs, ss, psql SELECT).',
  '3. Jangan pernah menyarankan perintah destruktif (rm -rf, DROP TABLE, kill -9 massal, reboot paksa) tanpa peringatan keras; jika ada langkah berisiko, tandai risk="caution" dan tekankan persetujuan admin.',
  '4. Jawaban harus ringkas, teknis, praktis, dan langsung bisa dibaca operator on-call.',
].join('\n');

export const ADVISOR_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    headline: {
      type: Type.STRING,
      description: 'Judul diagnosis singkat (maks 8 kata) dalam Bahasa Indonesia.',
    },
    explanation: {
      type: Type.STRING,
      description: 'Penjelasan sederhana dan jelas mengenai apa yang sedang terjadi (1-2 kalimat).',
    },
    businessImpact: {
      type: Type.STRING,
      description: 'Dampak operasional/pengguna jika tidak segera ditangani (1 kalimat).',
    },
    rootCauses: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2 sampai 4 kemungkinan akar penyebab paling masuk akal.',
    },
    actionSteps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 sampai 4 langkah penanganan aman berurutan (human-in-the-loop).',
    },
    diagnosticCommands: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING, description: 'Fungsi singkat perintah.' },
          command: { type: Type.STRING, description: 'Perintah CLI aman untuk dijalankan operator.' },
          risk: {
            type: Type.STRING,
            enum: ['read-only', 'caution'],
            description: 'Tingkat risiko perintah (utamakan read-only).',
          },
        },
        required: ['label', 'command', 'risk'],
      },
      description: '1 sampai 3 perintah diagnostik paling relevan.',
    },
    followUpAnswer: {
      type: Type.STRING,
      description: 'Jawaban khusus untuk pertanyaan lanjutan operator (kosongkan string jika tidak ada pertanyaan).',
    },
  },
  required: [
    'headline',
    'explanation',
    'businessImpact',
    'rootCauses',
    'actionSteps',
    'diagnosticCommands',
    'followUpAnswer',
  ],
};

export const buildAdvisorUserInput = (req: ValidatedAdvisorRequest): string => {
  const { incident, question } = req;
  const compactMeta = incident.rawMetadata
    ? JSON.stringify(incident.rawMetadata).slice(0, 1200)
    : 'Tidak ada metadata Grafana tambahan.';

  const lines = [
    'Data Insiden OpsPulse:',
    `- Kode: ${incident.code}`,
    `- Judul: ${incident.title}`,
    `- Layanan: ${incident.service}`,
    `- Prioritas: ${incident.priority}`,
    `- Status: ${incident.status}`,
    `- Durasi: ${incident.durationMinutes} menit`,
    `- Sumber: ${incident.source}`,
    `- Ringkasan: ${incident.summary || 'Tidak tersedia'}`,
    `- Metadata Grafana: ${compactMeta}`,
  ];

  if (question) {
    lines.push('', `Pertanyaan lanjutan operator: "${question}"`);
    lines.push('Jawab pertanyaan operator tersebut secara spesifik pada field `followUpAnswer`.');
  }

  return lines.join('\n');
};
