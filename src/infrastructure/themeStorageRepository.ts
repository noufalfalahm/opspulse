export type ThemeMode = 'dark' | 'light';

const THEME_STORAGE_KEY = 'opspulse:theme:v1';

export const loadThemeFromStorage = (): ThemeMode => {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
    return 'dark';
  } catch {
    return 'dark';
  }
};

export const saveThemeToStorage = (theme: ThemeMode): void => {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Abaikan kegagalan penulisan preferensi tema saat penyimpanan dibatasi.
  }
};
