import { brand, palette } from '@kit/design'

export const modes = [
  { key: 'light', label: '浅色' },
  { key: 'dark', label: '深色' },
  { key: 'system', label: '跟随系统' },
] as const

export const defaults = {
  mode: 'system' as (typeof modes)[number]['key'],
  accent: brand.primary,
  large: false,
  compact: false,
  hints: true,
  companion: brand.features.assistant,
  walking: true,
  pinned: true,
  desktopPet: true,
}
export const storageKey = 'kit.desktop.preferences.v1'

export function readPreferences() {
  try {
    const p = JSON.parse(localStorage.getItem(storageKey) || '{}')
    return {
      mode: modes.find(({ key }) => key === p.mode)?.key ?? defaults.mode,
      accent: palette.includes(p.accent) ? String(p.accent) : defaults.accent,
      large: p.large === true,
      compact: p.compact === true,
      hints: p.hints !== false,
      companion: typeof p.companion === 'boolean' ? p.companion : defaults.companion,
      walking: p.walking !== false,
      pinned: p.pinned !== false,
      desktopPet: p.desktopPet !== false,
    }
  } catch {
    return { ...defaults }
  }
}
