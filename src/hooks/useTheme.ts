import { useCallback, useEffect, useState } from 'react';
import {
  loadThemeFromStorage,
  saveThemeToStorage,
  type ThemeMode,
} from '../infrastructure/themeStorageRepository';

export interface ThemeController {
  theme: ThemeMode;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
}

export const useTheme = (): ThemeController => {
  const [theme, setTheme] = useState<ThemeMode>(loadThemeFromStorage);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveThemeToStorage(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((previous) => (previous === 'dark' ? 'light' : 'dark'));
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setTheme(mode);
  }, []);

  return { theme, toggleTheme, setThemeMode };
};
