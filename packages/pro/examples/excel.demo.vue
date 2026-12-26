<script setup lang="ts">
import { ref } from 'vue'
import { Button, importXlsx, exportXlsx, type SheetRow } from '@kit/ui'
const columns = [
  { key: 'id', label: '编号', required: true },
  { key: 'name', label: '名称', required: true },
]
const rows = ref<SheetRow[]>([
  { id: '0001', name: '示例项目' },
  { id: '0002', name: '开发文档' },
])
const file = ref<HTMLInputElement>(),
  busy = ref(false),
  error = ref(''),
  status = ref('示例数据')
async function run(action: 'load' | 'save' | 'template') {
  if (busy.value) return
  const input = file.value?.files?.[0]
  if (action === 'load' && !input) return
  busy.value = true
  error.value = ''
  try {
    if (action === 'load' && input) {
      rows.value = await importXlsx(input, columns)
      status.value = '已导入 ' + rows.value.length + ' 行'
    } else {
      await exportXlsx(
        columns,
        action === 'template' ? [] : rows.value,
        action === 'template' ? '导入模板' : '示例数据',
      )
      status.value = '已生成文件'
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : '操作失败，请重试'
  } finally {
    busy.value = false
    if (file.value) file.value.value = ''
  }
}
</script>
<template>
  <div class="demo-block">
    <div class="demo-buttons">
      <input type="file" hidden ref="file" accept=".xlsx" @change="run('load')" />
      <Button type="primary" :loading="busy" @click="file?.click()">导入 Excel</Button>
      <Button :disabled="busy" @click="run('save')">导出 Excel</Button>
      <Button :disabled="busy" @click="run('template')">下载模板</Button>
    </div>
    <p v-if="error" role="alert" style="color: var(--bad)">{{ error }}</p>
    <table>
      <thead>
        <tr>
          <th v-for="c in columns" :key="c.key">{{ c.label }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, i) in rows.slice(0, 5)" :key="i">
          <td>{{ row.id }}</td>
          <td>{{ row.name }}</td>
        </tr>
      </tbody>
    </table>
    <output>{{ status }} · 最多预览前 5 行</output>
  </div>
</template>
<style scoped>
table {
  width: 100%;
  text-align: left;
  table-layout: fixed;
  border-collapse: collapse;
}
td,
th {
  border-bottom: 1px solid var(--line);
  padding: 10px;
  overflow-wrap: anywhere;
}
th {
  background: var(--hover);
}
</style>
