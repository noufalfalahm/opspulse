import type { IncidentRecord } from '../domain/incidentSchema';

const SOUND_PREF_KEY = 'opspulse:alert-sound:v1';

export const loadAlertSoundEnabled = (): boolean => {
  try {
    const raw = window.localStorage.getItem(SOUND_PREF_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
};

export const saveAlertSoundEnabled = (enabled: boolean): void => {
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, String(enabled));
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi
  }
};

export const requestBrowserNotificationPermission = async (): Promise<NotificationPermission | 'unsupported'> => {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
};

export const playAlertChime = (isCritical: boolean): void => {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = isCritical ? [880, 660, 880] : [660, 784];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.14;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.13);
    });

    window.setTimeout(() => void ctx.close().catch(() => undefined), 700);
  } catch {
    // Browser autoplay policy mungkin memblokir audio sebelum interaksi user pertama
  }
};

export const notifyIncomingIncident = (
  incident: IncidentRecord,
  soundEnabled: boolean,
): void => {
  const isCritical = incident.priority === 'Kritis';
  if (soundEnabled) playAlertChime(isCritical);

  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    new Notification(`OpsPulse · ${incident.priority}: ${incident.service}`, {
      body: `${incident.code} — ${incident.title}`,
      tag: incident.id,
    });
  } catch {
    // Abaikan jika browser membatasi Notification constructor
  }
};
