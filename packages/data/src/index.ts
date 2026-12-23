export type Item = { id: string; name: string; status: string; [key: string]: string }
export type Filters = { q: string; status: string; criteria?: Record<string, string> }
export type Query = Filters & { page: number; size: number }
export type Result = { items: Item[]; total: number; counts: number[] }
export interface Source {
  list(query: Query, signal: AbortSignal): Promise<Result>
  save(row: Item): Promise<void>
  remove(id: string): Promise<void>
}
export const userStatuses = ['正常', '未激活', '已停用']
export const orderStatuses = ['已完成', '处理中', '已取消']
const names = [
  '陈思远',
  '林晓雨',
  '周子航',
  '许安然',
  '沈一鸣',
  '方若溪',
  '顾嘉宁',
  '吴晨曦',
  '刘星宇',
  '江予安',
  '李文昊',
  '夏明月',
  '宋云帆',
  '陆青禾',
  '齐书言',
  '温知夏',
  '张景行',
  '唐思琪',
  '韩文杰',
  '赵明轩',
]
const handles = [
  'siyuan',
  'xiaoyu',
  'zihang',
  'anran',
  'yiming',
  'ruoxi',
  'jianing',
  'chenxi',
  'xingyu',
  'yuan',
  'wenhao',
  'mingyue',
  'yunfan',
  'qinghe',
  'shuyan',
  'zhixia',
  'jingxing',
  'siqi',
  'wenjie',
  'mingxuan',
]
export const roles = ['管理员', '编辑', '普通用户', '访客']
export const teams = ['产品研发部', '设计中心', '市场运营部', '销售部', '人力资源部']
export function seed(key: string): Item[] {
  const order = key === 'orders'
  if (!order && key !== 'users') return []
  return Array.from({ length: order ? 86 : 128 }, (_, i): Item => {
    const n = i % names.length,
      name = names[n] + (i >= names.length ? ' ' + (Math.floor(i / names.length) + 1) : '')
    const status = [0, 0, 1, 0, 2, 0, 0, 1, 0, 0, 0, 0, 0][i % 13]
    const date = new Date(Date.now() - i * 13540000 - 320000).toLocaleString('sv-SE').slice(0, 16)
    const id = String(10001 + i)
    return order
      ? {
          id,
          name: 'MO' + String(202600001 + i),
          customer: name,
          product: ['团队版年付', '云存储扩容包', '专业版月付', '个人版年付'][i % 4],
          amount: String([1299, 120, 69, 399][i % 4]),
          status: orderStatuses[status],
          date,
        }
      : {
          id,
          name,
          email: handles[n] + (i >= names.length ? i : '') + '@example.com',
          department: teams[i % 5],
          role: roles[[0, 1, 2, 2, 3, 1, 0, 2][i % 8]],
          status: userStatuses[status],
          date,
        }
  })
}
export function search(rows: Item[], statuses: string[], query: Query): Result {
  const { q, status, page, size } = query
  const term = q.trim().toLowerCase()
  const criteria = Object.entries(query.criteria ?? {})
    .map(([key, value]) => [key, value.trim().toLowerCase()] as const)
    .filter(([, value]) => value)
  const start = (page - 1) * size
  const totals = new Map<string, number>()
  const items: Item[] = []
  let total = 0
  for (const row of rows) {
    totals.set(row.status, (totals.get(row.status) ?? 0) + 1)
    if (status && row.status !== status) continue
    if (
      criteria.some(
        ([key, value]) => !Object.hasOwn(row, key) || !row[key].toLowerCase().includes(value),
      )
    )
      continue
    if (term && !Object.values(row).some((value) => value.toLowerCase().includes(term))) continue
    if (total >= start && items.length < size) items.push(row)
    total++
  }
  return {
    items,
    total,
    counts: [rows.length, ...statuses.map((s) => totals.get(s) ?? 0)],
  }
}
export function save(rows: Item[], item: Item) {
  const i = rows.findIndex((r) => r.id === item.id)
  if (i < 0) rows.unshift(item)
  else rows[i] = item
}
export function makeSource(key: string, statuses: string[], base = ''): Source {
  if (base) {
    const url = base.replace(/\/$/, '') + '/' + key
    async function send(path: string, init?: RequestInit) {
      const response = await fetch(url + path, init)
      if (!response.ok) throw Error('接口返回 ' + response.status)
      return response.json()
    }
    return {
      list: ({ q, status, page, size, criteria }, signal) => {
        const params = new URLSearchParams({ q, status, page: String(page), size: String(size) })
        for (const [key, value] of Object.entries(criteria ?? {})) {
          if (value.trim()) params.set('filter[' + key + ']', value.trim())
        }
        return send('?' + params.toString(), { signal })
      },
      save: async (row) => {
        await send('', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(row),
        })
      },
      remove: async (id) => {
        await send('/' + encodeURIComponent(id), { method: 'DELETE' })
      },
    }
  }
  const cache = 'kit.demo.' + key
  const read = (): Item[] => JSON.parse(localStorage.getItem(cache) ?? 'null') ?? seed(key)
  const write = (rows: Item[]) => localStorage.setItem(cache, JSON.stringify(rows))
  return {
    async list(query) {
      return search(read(), statuses, query)
    },
    async save(row) {
      const rows = read()
      save(rows, row)
      write(rows)
    },
    async remove(id) {
      write(read().filter((r) => r.id !== id))
    },
  }
}
