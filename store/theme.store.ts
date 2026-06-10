import { create } from 'zustand';

type Theme = 'light' | 'dark';

interface ThemeState {
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: 'light',

  setTheme: (theme) => {
    set({ theme });
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem('docnile_theme', theme);
    }
  },

  toggleTheme: () => {
    const next = get().theme === 'light' ? 'dark' : 'light';
    get().setTheme(next);
  },
}));

// Call on app init
export function initTheme() {
  if (typeof window === 'undefined') return;
  const saved = (localStorage.getItem('docnile_theme') as Theme) || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  useThemeStore.getState().setTheme(saved);
}
