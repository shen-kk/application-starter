export const storageKey = 'kit.mobile.preferences.v1'
export const defaults = { dark: false, large: false, compact: false, hints: true }
export type Settings = typeof defaults

export const options: { key: keyof Settings; label: string; hint: string }[] = [
  { key: 'dark', label: '深色模式', hint: '使用深色页面背景' },
  { key: 'large', label: '放大文字', hint: '使用更大的正文字号' },
  { key: 'compact', label: '紧凑布局', hint: '缩小设置项之间的间距' },
  { key: 'hints', label: '显示说明', hint: '在设置项下方显示简短说明' },
]

export function decodeSettings(raw: string): Settings {
  const result = { ...defaults }
  try {
    const data = JSON.parse(raw)
    for (const { key } of options) {
      if (typeof data[key] === 'boolean') result[key] = data[key]
    }
  } catch {
    return result
  }
  return result
}
