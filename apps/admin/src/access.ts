import { catalog } from './catalog'
import { computed, ref } from 'vue'
import { pages } from './pages'
import { Toast } from '@kit/ui'
import type { Operation } from '@kit/pro'

export const profiles = [
  { id: 'admin', name: '林一凡', role: '系统管理员', description: '管理菜单和角色权限' },
  { id: 'editor', name: '沈淮', role: '普通成员', description: '按授权查看和编辑页面' },
  { id: 'viewer', name: '许欣', role: '只读访客', description: '浏览已开放的页面' },
]
export const operations = [
  { key: 'view', label: '查看' },
  { key: 'create', label: '新增' },
  { key: 'edit', label: '编辑' },
  { key: 'delete', label: '删除' },
  { key: 'export', label: '导出' },
] as const
type Action = Operation | 'view'
export type MenuEntry = {
  key: string
  title: string
  visible: boolean
  grants: Record<string, Action[]>
}
const identityKey = 'kit.demo.identity'
const accessKey = 'kit.demo.access.v1'

export function defaultMenus(): MenuEntry[] {
  return [...pages, ...catalog].map((p) => ({
    key: p.key,
    title: p.title,
    visible: true,
    grants: {
      editor:
        import.meta.env.MODE === 'list-tests' && p.key === 'orders'
          ? ['view', 'create', 'edit', 'export']
          : ['view'],
      viewer: ['view'],
    },
  }))
}
function loadMenus() {
  const entries = defaultMenus()
  try {
    const saved = JSON.parse(localStorage.getItem(accessKey) || '[]')
    if (!Array.isArray(saved)) return entries
    const order = new Map(saved.map((entry, i) => [entry.key, i]))
    for (const menu of entries) {
      const item = saved.find((x) => x.key === menu.key)
      if (!item) continue
      if (typeof item.title === 'string' && item.title.trim())
        menu.title = item.title.trim().slice(0, 24)
      menu.visible = item.visible !== false
      for (const id of ['editor', 'viewer']) {
        const rules = item.grants?.[id]
        if (Array.isArray(rules))
          menu.grants[id] = operations.map((o) => o.key).filter((k) => rules.includes(k))
      }
    }
    return entries.sort((a, b) => (order.get(a.key) ?? Infinity) - (order.get(b.key) ?? Infinity))
  } catch {
    return defaultMenus()
  }
}
export const menus = ref(loadMenus())
export function saveMenus(entries: MenuEntry[]) {
  if (!admin.value) return false
  const titles = entries.map((entry) => entry.title.trim())
  if (
    titles.some((t) => !t) ||
    new Set([...titles, '工作台', '菜单与权限']).size !== titles.length + 2
  ) {
    Toast.error('菜单名称不能为空或重复')
    return false
  }
  try {
    const result = entries.map((entry, i) => ({ ...entry, title: titles[i] }))
    localStorage.setItem(accessKey, JSON.stringify(result))
    menus.value = loadMenus()
    return true
  } catch {
    Toast.error('无法保存到本机')
    return false
  }
}

function restoreIdentity() {
  try {
    return profiles.find((p) => p.id === sessionStorage.getItem(identityKey)) ?? null
  } catch {
    return null
  }
}
export const identity = ref(restoreIdentity())
export const admin = computed(() => identity.value?.id === 'admin')
export function setIdentity(next: (typeof profiles)[number] | null) {
  identity.value = next
  try {
    if (next) sessionStorage.setItem(identityKey, next.id)
    else sessionStorage.removeItem(identityKey)
  } catch {
    Toast.warning('本次身份仅在当前页面有效')
  }
}
export function allowed(resource: string, action: Action) {
  const menu = menus.value.find((m) => m.key === resource)
  if (!identity.value || !menu?.visible) return false
  if (admin.value) return true
  const rules = menu.grants[identity.value.id] ?? []
  return rules.includes('view') && rules.includes(action)
}
export const visibleMenus = computed(() => menus.value.filter((m) => allowed(m.key, 'view')))
export function permitted(path: string) {
  if (!identity.value) return false
  if (path === '/overview') return true
  if (path === '/access') return admin.value
  return visibleMenus.value.some((menu) => '/' + menu.key === path)
}
export function landing() {
  return '/overview'
}
