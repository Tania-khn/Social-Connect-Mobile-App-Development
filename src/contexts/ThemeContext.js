/**
 * ThemeContext — wraps the theme system with light/dark mode support.
 *
 * The active color palette is swapped based on `mode`.
 * Toggle via `toggleMode()` — persisted to AsyncStorage in a real app.
 */
import React, {createContext, useContext, useMemo, useState, useCallback} from 'react';
import {colors as lightColors, gradients, spacing, radii, layout, typography} from '@theme/index';
import {darkColors} from '@theme/dark';

const ThemeContext = createContext(null);

export function ThemeProvider({children}) {
  const [mode, setMode] = useState('light');

  const toggleMode = useCallback(() => {
    setMode(prev => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const value = useMemo(
    () => ({
      mode,
      setMode,
      toggleMode,
      isDark: mode === 'dark',
      colors: mode === 'dark' ? darkColors : lightColors,
      gradients,
      spacing,
      radii,
      layout,
      typography,
    }),
    [mode, toggleMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside <ThemeProvider>');
  }
  return ctx;
}
