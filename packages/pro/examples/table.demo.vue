<script setup lang="ts">
import { provide } from 'vue'
import ListPage from '@kit/pro/ListPage'
import { defineListPage, tablePolicy } from '@kit/pro'
import { search, save, type Item } from '@kit/data'
const compact = defineModel<boolean>('compact', { default: false })
const statuses = ['在售', '下架']
let rows: Item[] = Array.from({ length: 13 }, (_, i) => ({
  id: String(i),
  name: '产品 ' + (i + 1),
  status: statuses[i % 2],
}))
provide(tablePolicy, { allowed: () => true, plugins: [] })
const schema = defineListPage({
  key: 'demo-products',
  title: '商品管理',
  entity: '商品',
  statuses,
  fields: [
    { key: 'name', label: '商品名称' },
    { key: 'status', label: '商品状态' },
  ],
  source: {
    async list(query) {
      return search(rows, statuses, query)
    },
    async save(item) {
      save(rows, item)
    },
    async remove(id) {
      rows = rows.filter((row) => row.id !== id)
    },
  },
})
</script>
<template>
  <ListPage :schema="schema" :compact="compact" @density="compact = !compact" />
</template>
