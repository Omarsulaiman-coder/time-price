export const BRAND_DOMAIN = 'hours.keepmoving.co.in';
export const BRAND_URL = 'https://hours.keepmoving.co.in';

export type ThemeId =
  | 'monochrome-white'
  | 'monochrome-black'
  | 'precision-light'
  | 'indigo-light'
  | 'obsidian-dark'
  | 'emerald-dark'
  | 'amber-dark';

export interface ThemePreset {
  id: ThemeId;
  name: string;
  mode: 'light' | 'dark';
  description: string;
  swatches: [string, string, string];
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'monochrome-black',
    name: 'Pure Black',
    mode: 'dark',
    description: 'Signature pitch-black architectural canvas with pure white typography and inverted high-contrast actions.',
    swatches: ['#000000', '#121212', '#ffffff'],
  },
  {
    id: 'monochrome-white',
    name: 'Pure White',
    mode: 'light',
    description: 'High-contrast crisp white canvas with pure black ink and minimalist hairline borders.',
    swatches: ['#ffffff', '#f5f5f5', '#000000'],
  },
  {
    id: 'precision-light',
    name: 'Precision Light',
    mode: 'light',
    description: 'Clean architectural slate and cobalt blue for daytime operations.',
    swatches: ['#f8fafc', '#ffffff', '#2563eb'],
  },
  {
    id: 'indigo-light',
    name: 'Royal Indigo',
    mode: 'light',
    description: 'Warm alabaster canvas paired with executive indigo accents.',
    swatches: ['#f5f6fa', '#ffffff', '#4f46e5'],
  },
  {
    id: 'obsidian-dark',
    name: 'Obsidian Pro',
    mode: 'dark',
    description: 'Deep graphite NOC dark mode with crisp sapphire highlights.',
    swatches: ['#020617', '#0f172a', '#3b82f6'],
  },
  {
    id: 'emerald-dark',
    name: 'Emerald Vault',
    mode: 'dark',
    description: 'Sovereign dark slate with high-contrast banking emerald accents.',
    swatches: ['#03110d', '#091f19', '#10b981'],
  },
  {
    id: 'amber-dark',
    name: 'Amber Terminal',
    mode: 'dark',
    description: 'Low-glare charcoal DBA console with warm amber accents.',
    swatches: ['#0c0a09', '#1c1917', '#d97706'],
  },
];

const STORAGE_KEY = 'keepmoving_theme_preset_v2';

export function isDarkTheme(id: ThemeId): boolean {
  const found = THEME_PRESETS.find((t) => t.id === id);
  return found ? found.mode === 'dark' : true;
}

export function loadSavedTheme(): ThemeId {
  if (typeof window === 'undefined') return 'monochrome-black';
  const saved = window.localStorage.getItem(STORAGE_KEY) as ThemeId | null;
  if (saved && THEME_PRESETS.some((t) => t.id === saved)) {
    return saved;
  }
  return 'monochrome-black';
}

export function applyTheme(id: ThemeId): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = id;
  root.classList.toggle('dark', isDarkTheme(id));
  window.localStorage.setItem(STORAGE_KEY, id);
}
