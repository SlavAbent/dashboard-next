import type { Theme } from '@lib/theme';
import { Laptop, MoonStar, Sun } from 'lucide-react';

export const appearanceOptions: Array<{
  value: Theme;
  label: string;
  icon: typeof Sun;
}> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: MoonStar },
  { value: 'device', label: 'System', icon: Laptop },
];

export const colorOptions: Array<{
  value: Extract<Theme, 'yellow' | 'green' | 'red'>;
  label: string;
  swatchClassName: string;
}> = [
  { value: 'yellow', label: 'Yellow', swatchClassName: 'bg-yellow-300' },
  { value: 'green', label: 'Green', swatchClassName: 'bg-green-300' },
  { value: 'red', label: 'Red', swatchClassName: 'bg-red-300' },
];
