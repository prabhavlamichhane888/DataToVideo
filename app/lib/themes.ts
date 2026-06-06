export const THEMES = {
  default: {
    background: '#070b12',
    surface: '#0d1520',
    border: '#1a2638',
    text: '#e8edf5',
    textMuted: '#4a607a',
    accent: '#00d4ff',
  },
  light: {
    background: '#f8fafc',
    surface: '#ffffff',
    border: '#e2e8f0',
    text: '#0f172a',
    textMuted: '#64748b',
    accent: '#3b82f6',
  },
  neon: {
    background: '#08030f',
    surface: '#10041c',
    border: '#2d1040',
    text: '#f0e8ff',
    textMuted: '#8b5cf6',
    accent: '#a855f7',
  },
} as const

export type ThemeSlug = keyof typeof THEMES
export type ThemeColors = (typeof THEMES)[ThemeSlug]

export function getTheme(slug: string): ThemeColors {
  return THEMES[slug as ThemeSlug] ?? THEMES.default
}
