<script setup lang="ts">
import { computed, useId } from 'vue'
import { ChevronDown, RotateCcw, Search } from '@lucide/vue'
import { Button, Input, Select } from '@kit/ui'
import type { ListSchema } from './index'
const props = defineProps<{
  schema: ListSchema
  filters: { q: string; status: string; criteria: Record<string, string> }
}>()
defineEmits<{ search: []; reset: [] }>()
const id = useId()
const expanded = defineModel<boolean>('expanded', { default: false })
const extra = computed(() => props.schema.fields.filter((f) => f.searchable && f.key !== 'status'))
const count = computed(
  () => extra.value.filter((f) => props.filters.criteria[f.key]?.trim()).length,
)
const options = (values: string[]) => values.map((value) => ({ label: value, value }))
</script>
<template>
  <div class="filterbar">
    <form role="search" @submit.prevent="$emit('search')">
      <div class="search-field">
        <label :for="id + '-q'">关键词</label>
        <Input
          :id="id + '-q'"
          v-model:value="filters.q"
          :placeholder="'搜索' + schema.entity + '信息'"
          allow-clear
        />
      </div>
      <div class="search-field">
        <label :for="id + '-status'">{{
          schema.fields.find((f) => f.key === 'status')?.label
        }}</label>
        <Select
          :id="id + '-status'"
          v-model:value="filters.status"
          :options="[{ value: '', label: '全部状态' }, ...options(schema.statuses)]"
        />
      </div>
      <template v-if="expanded">
        <div class="search-field" v-for="f in extra" :key="f.key">
          <label :for="id + '-extra-' + f.key">{{ f.label }}</label>
          <Select
            v-if="f.options"
            :id="id + '-extra-' + f.key"
            :value="filters.criteria[f.key] || ''"
            :options="[{ value: '', label: '全部' + f.label }, ...options(f.options)]"
            @update:value="filters.criteria[f.key] = String($event ?? '')"
          />
          <Input
            v-else
            :id="id + '-extra-' + f.key"
            v-model:value="filters.criteria[f.key]"
            allow-clear
            :placeholder="'请输入' + f.label"
          />
        </div>
      </template>
      <div class="search-actions">
        <Button @click="$emit('reset')"><RotateCcw :size="14" />重置</Button>
        <Button html-type="submit" type="primary"><Search :size="15" />查询</Button>
        <button
          v-if="extra.length"
          type="button"
          :aria-expanded="expanded"
          @click="expanded = !expanded"
        >
          {{ expanded ? '收起' : count ? '展开 (' + count + ')' : '展开'
          }}<ChevronDown :size="15" />
        </button>
      </div>
    </form>
  </div>
</template>
<style scoped>
.filterbar {
  container-type: inline-size;
  flex: none;
  background: var(--surface);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  border: 1px solid var(--line);
  padding: 18px var(--gap);
  max-height: min(40dvh, 300px);
  overflow: auto;
}
.filterbar form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr)) minmax(220px, 0.9fr);
  align-items: center;
  gap: 14px 24px;
}
.search-field {
  display: grid;
  grid-template-columns: 5em minmax(0, 1fr);
  align-items: center;
  gap: 12px;
}
.search-field label {
  text-align: right;
  color: var(--ink);
}
.search-actions {
  grid-column: -2/-1;
  grid-row: 1;
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  align-items: center;
}
.search-actions > button:last-child:not(.ant-btn) {
  color: var(--primary);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}
[aria-expanded='true'] svg {
  transform: rotate(180deg);
}
@container (max-width:790px) {
  .filterbar form {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  .search-actions {
    grid-column: 1/-1;
    grid-row: auto;
  }
  .search-field {
    grid-template-columns: auto minmax(0, 1fr);
    gap: 8px;
  }
}
@container (max-width:505px) {
  .filterbar form {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }
  .search-field {
    grid-template-columns: 4.5em minmax(0, 1fr);
  }
  .search-actions {
    gap: 8px;
  }
  .search-actions .ant-btn {
    padding-inline: 10px;
  }
}
@media (max-width: 650px) {
  .filterbar {
    padding: 12px;
  }
}
</style>
