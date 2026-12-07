import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

interface ThemeCtx {
  dark: boolean;
  toggle: () => void;
}

export interface ChartColors {
  grid: string;
  tick: string;
  tipBg: string;
  tipBorder: string;
  tipText: string;
}

const Ctx = createContext<ThemeCtx | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sams_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('sams_theme', dark ? 'dark' : 'light');
    } catch {
      /* storage unavailable */
    }
  }, [dark]);

  return <Ctx.Provider value={{ dark, toggle: () => setDark((d) => !d) }}>{children}</Ctx.Provider>;
}

export function useTheme(): ThemeCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}

// Added fix: Dashboard imports useChartColors, which did not exist in the original.
export function useChartColors(): ChartColors {
  const { dark } = useTheme();
  return dark
    ? { grid: '#243052', tick: '#8e99b8', tipBg: '#111831', tipBorder: '#243052', tipText: '#e8ecf8' }
    : { grid: '#e4e8f2', tick: '#66708a', tipBg: '#ffffff', tipBorder: '#e4e8f2', tipText: '#0f1733' };
}
