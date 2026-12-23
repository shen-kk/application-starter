<script setup lang="ts">
import { computed } from 'vue'
import { ChevronLeft, ChevronRight, Copy } from '@lucide/vue'
import { Button, Drawer, Toast } from '@kit/ui'
import type { Item } from '@kit/data'
import type { ListSchema } from './index'
const props = defineProps<{ schema: ListSchema; rows: Item[]; editable: boolean }>()
const index = defineModel<number>({ required: true })
const emit = defineEmits<{ edit: [item: Item] }>()
const record = computed(() => props.rows[index.value])
async function copyId() {
  try {
    await navigator.clipboard.writeText(record.value.id)
    Toast.success('已复制记录 ID')
  } catch {
    Toast.error('无法访问剪贴板，请手动复制 ID')
  }
}
</script>
<template>
  <Drawer
    v-if="record"
    open
    :title="schema.entity + '详情'"
    width="min(440px,100vw)"
    @close="index = -1"
  >
    <div class="detail-heading">
      <strong>{{ record.name }}</strong
      ><button type="button" title="复制记录 ID" @click="copyId">
        ID {{ record.id }} <Copy :size="14" />
      </button>
    </div>
    <dl>
      <template v-for="field in schema.fields" :key="field.key">
        <dt>{{ field.label }}</dt>
        <dd>
          {{
            field.type === 'money'
              ? '¥' +
                Number(record[field.key]).toLocaleString('zh-CN', { minimumFractionDigits: 2 })
              : record[field.key] || '—'
          }}
        </dd>
      </template>
    </dl>
    <template #footer>
      <div class="detail-nav">
        <Button title="上一条" :disabled="index === 0" @click="index--"
          ><ChevronLeft :size="16"
        /></Button>
        {{ index + 1 }} / {{ rows.length }}
        <Button title="下一条" :disabled="index === rows.length - 1" @click="index++"
          ><ChevronRight :size="16"
        /></Button>
        <Button
          v-if="editable"
          type="primary"
          style="margin-left: auto"
          @click="emit('edit', record)"
          >编辑{{ schema.entity }}</Button
        >
      </div>
    </template>
  </Drawer>
</template>
<style scoped>
.detail-heading {
  display: grid;
  gap: 6px;
  overflow-wrap: anywhere;
}
.detail-heading strong {
  color: var(--ink);
  font-size: 1.35em;
}
.detail-heading button,
.detail-nav {
  display: flex;
  gap: 10px;
  align-items: center;
  color: var(--muted);
}
.detail-heading button {
  font-size: 0.92em;
  justify-self: start;
  word-break: break-all;
  text-align: left;
}
.detail-heading button:hover {
  color: var(--primary);
}
dl {
  display: grid;
  grid-template-columns: 7em minmax(0, 1fr);
  margin: 24px 0;
}
dt,
dd {
  padding: 14px 0;
  border-top: 1px solid var(--line);
  overflow-wrap: anywhere;
}
dt {
  color: var(--muted);
}
dd {
  color: var(--ink);
}
.detail-nav {
  padding: 6px 2px;
}
</style>
