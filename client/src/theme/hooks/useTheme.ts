import { useLayoutEffect, useState } from 'react';
import { themeStorageKey } from '../consts/theme.consts';
import type { Theme } from '../types/theme.types';
import { parseTheme } from '../utils/theme.utils';

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return parseTheme(window.localStorage.getItem(themeStorageKey));
    } catch {
      return 'system';
    }
  });

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function chooseTheme(value: string) {
    const choice = parseTheme(value);
    setTheme(choice);
    try {
      if (choice === 'system') window.localStorage.removeItem(themeStorageKey);
      else window.localStorage.setItem(themeStorageKey, choice);
    } catch {
      // The theme still applies when storage is unavailable.
    }
  }

  return { theme, chooseTheme };
}
