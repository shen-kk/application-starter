<script setup lang="ts">
import { reactive, ref } from 'vue'
import { defineListPage } from '@kit/pro'
import ListSearch from '@kit/pro/ListSearch'
const schema = defineListPage({
  key: 'products',
  title: '商品管理',
  entity: '商品',
  statuses: ['在售', '下架'],
  fields: [
    { key: 'name', label: '商品名称' },
    { key: 'status', label: '商品状态' },
    { key: 'category', label: '分类', searchable: true, options: ['服装', '食品'] },
  ],
})
const filters = reactive({ q: '', status: '', criteria: {} })
const result = ref('')
function search() {
  result.value = JSON.stringify(filters)
}
function reset() {
  Object.assign(filters, { q: '', status: '', criteria: {} })
  search()
}
</script>
<template>
  <ListSearch :schema="schema" :filters="filters" @search="search" @reset="reset" />
  <output>{{ result || '点击查询可查看参数' }}</output>
</template>
