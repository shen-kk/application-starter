import { defineStore } from 'pinia'
import { brand, palette } from '@kit/design'
export const defaults = {
  mode: 'system',
  compact: false,
  collapsed: false,
  tabs: true,
  primary: brand.primary,
  radius: 12,
  fontSize: 14,
  watermark: false,
  shadow: false,
  animation: true,
  companion: brand.features.assistant,
  walking: true,
  layout: 'side',
  vision: 'default',
}
export function decode(raw: string) {
  const input = JSON.parse(raw)
  if (!input || typeof input !== 'object' || !('mode' in input) || !('primary' in input))
    throw Error('无效的偏好配置')
  const value = { ...defaults, ...input }
  if (
    !value ||
    Object.entries(defaults).some(([key, v]) => typeof value[key] !== typeof v) ||
    !['default', 'gray', 'contrast'].includes(value.vision) ||
    !['side', 'top'].includes(value.layout) ||
    !palette.includes(value.primary) ||
    !['light', 'system', 'dark'].includes(value.mode) ||
    ![0, 6, 12, 18].includes(value.radius) ||
    ![13, 14, 15, 16].includes(value.fontSize)
  )
    throw Error('配置格式错误')
  return Object.fromEntries(Object.keys(defaults).map((k) => [k, value[k]])) as typeof defaults
}
export const usePreferences = defineStore('preferences', {
  state: () => {
    try {
      return decode(localStorage.getItem('kit.prefs') || '')
    } catch {
      return { ...defaults }
    }
  },
})
