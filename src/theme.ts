export type Theme = 'light' | 'dark'

export function readTheme(): Theme {
  try {
    const saved = localStorage.getItem('planora.theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch { /* storage unavailable: use the system setting */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Colours offered for avatars, projects and events; all keep white text above 4.5:1 contrast. */
export const PALETTE = ['#b45309', '#1d4ed8', '#be185d', '#0e7490', '#047857', '#6d28d9', '#b91c1c', '#3f3f46']
