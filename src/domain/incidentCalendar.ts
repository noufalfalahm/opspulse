const MS_PER_DAY = 86_400_000;

const padTwoDigits = (value: number): string => String(value).padStart(2, '0');

export const toIsoDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = padTwoDigits(date.getMonth() + 1);
  const day = padTwoDigits(date.getDate());
  return `${year}-${month}-${day}`;
};

export const getTodayIsoDate = (): string => toIsoDateString(new Date());

export const getIsoDateDaysAgo = (daysAgo: number, referenceDate = new Date()): string => {
  const normalized = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  normalized.setDate(normalized.getDate() - daysAgo);
  return toIsoDateString(normalized);
};

export const parseIsoDate = (isoDate: string): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;

  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  const candidate = new Date(year, month - 1, day);

  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }

  return candidate;
};

export const getDaysElapsedSince = (isoDate: string, referenceDate = new Date()): number => {
  const target = parseIsoDate(isoDate);
  if (!target) return Number.POSITIVE_INFINITY;

  const todayStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  return Math.floor((todayStart.getTime() - target.getTime()) / MS_PER_DAY);
};

const SHORT_MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export const formatDisplayDate = (isoDate: string): string => {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return isoDate;

  const day = padTwoDigits(parsed.getDate());
  const month = SHORT_MONTHS_ID[parsed.getMonth()];
  return `${day} ${month} ${parsed.getFullYear()}`;
};

export const formatShortAxisDate = (isoDate: string): string => {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return isoDate;

  const day = padTwoDigits(parsed.getDate());
  const month = SHORT_MONTHS_ID[parsed.getMonth()];
  return `${day} ${month}`;
};

export const formatDurationMinutes = (minutes: number): string => {
  if (!Number.isFinite(minutes) || minutes < 0) return '0 mnt';
  if (minutes < 60) return `${Math.round(minutes)} mnt`;

  const hours = Math.floor(minutes / 60);
  const remainder = Math.round(minutes % 60);
  if (remainder === 0) return `${hours} jam`;
  return `${hours}j ${remainder}m`;
};
