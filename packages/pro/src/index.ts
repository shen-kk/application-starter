import type { Item, Source, Query } from '@kit/data'
import type { Component, InjectionKey } from 'vue'

export type Field = {
  key: string
  label: string
  type?: 'name' | 'status' | 'date' | 'money' | 'email'
  options?: string[]
  min?: number
  searchable?: boolean
}
export interface ListSchema {
  key: string
  title: string
  entity: string
  statuses: string[]
  fields: Field[]
  record?: { titleKey: string; label: string; thumbnails?: Record<string, string> }
  source?: Source
}
export function defineListPage(config: ListSchema): ListSchema {
  const { fields, statuses, key } = config
  const keys = new Set(fields.map((f) => f.key))
  if (keys.size !== fields.length || !keys.has('name') || !keys.has('status') || keys.has('id'))
    throw new Error(key + ' 需要唯一的列名及 name 和 status 列，id 为记录标识')
  if (
    config.record &&
    !fields.some(
      (f) => f.key === config.record?.titleKey && !f.type && !['name', 'status'].includes(f.key),
    )
  )
    throw Error(key + ' 的组合列标题需要引用独立的文本字段')
  if (
    !statuses.length ||
    new Set(statuses).size !== statuses.length ||
    statuses.some((s) => !s.trim() || s !== s.trim())
  )
    throw new Error(key + ' 需要至少一种非空且不重复的状态')
  return {
    ...config,
    fields: fields.map((field) => {
      if (field.key === 'status') return { ...field, type: 'status', options: statuses }
      if (field.key === 'name') return { ...field, type: 'name' }
      return field
    }),
  }
}
export type Operation = 'create' | 'edit' | 'delete' | 'export'
export interface ToolbarPlugin {
  id: string
  label: string
  selectionLabel?: string
  icon: Component
  permission: Operation
  run: (input: {
    schema: ListSchema
    items: Item[]
    page: number
    selected?: boolean
    columns?: Field[]
  }) => Promise<void>
}
export const tablePolicy: InjectionKey<{
  allowed: (resource: string, action: Operation) => boolean
  plugins: ToolbarPlugin[]
}> = Symbol('tablePolicy')

// Owned by the admin tab bar. Isolated examples can omit the provider.
export interface ListState {
  query: Query & { criteria: Record<string, string> }
  filters: { q: string; status: string; criteria: Record<string, string> }
  showSearch: boolean
  expanded: boolean
}
export const listStates: InjectionKey<Map<string, ListState>> = Symbol('listStates')
