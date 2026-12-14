import { defaultCustomColor, isCustomColor, type Theme } from '@lib/theme';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type ThemeStore = {
  theme: Theme;
  customColor: string;
  setTheme: (theme: Theme) => void;
  setCustomColor: (color: string) => void;
};

export const useThemeStore = create<ThemeStore>()(
  persist(
    (set) => ({
      theme: 'device',
      customColor: defaultCustomColor,

      setTheme: (theme) => set({ theme }),
      setCustomColor: (color) => {
        if (isCustomColor(color)) set({ customColor: color, theme: 'custom' });
      },
    }),
    {
      name: 'theme-storage',
    }
  )
);
