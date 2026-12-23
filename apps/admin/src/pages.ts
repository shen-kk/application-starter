import type { ListSchema } from '@kit/pro'
const configs = import.meta.glob<ListSchema>('./views/*.ts', { eager: true, import: 'default' })
export const pages = Object.values(configs).sort((a, b) => rank(a.key) - rank(b.key))
function rank(key: string) {
  return key === 'users' ? 0 : key === 'orders' ? 1 : 2
}
