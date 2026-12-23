<script setup lang="ts">
import { ref } from 'vue'
import { ArrowDown, ArrowUp, GripVertical } from '@lucide/vue'
type Entry = { id: string; label: string }
const items = defineModel<Entry[]>({ required: true })
defineProps<{ disabled?: boolean }>()
const start = ref(-1),
  over = ref(-1),
  notice = ref('')
function move(from: number, to: number) {
  clear()
  if (from === to || !items.value[from] || !items.value[to]) return
  const next = items.value.slice()
  const [entry] = next.splice(from, 1)
  next.splice(to, 0, entry)
  items.value = next
  notice.value = entry.label + ' 已移至第 ' + (to + 1) + ' 位'
}
function clear() {
  start.value = over.value = -1
}
function drag(e: DragEvent, i: number) {
  start.value = i
  e.dataTransfer?.setData('text/plain', items.value[i].id)
}
</script>
<template>
  <div class="kit-sort">
    <p v-if="!items.length">暂无可排序项目</p>
    <div
      v-for="(item, i) in items"
      :key="item.id"
      :class="{ over: over === i }"
      :draggable="!disabled"
      @dragstart="drag($event, i)"
      @dragend="clear"
      @dragover.prevent="over = disabled ? -1 : i"
      @drop.prevent="!disabled && move(start, i)"
    >
      <GripVertical :size="17" /><span>{{ item.label }}</span>
      <button
        type="button"
        :aria-label="'上移' + item.label"
        :disabled="disabled || !i"
        @click="move(i, i - 1)"
      >
        <ArrowUp :size="17" />
      </button>
      <button
        type="button"
        :aria-label="'下移' + item.label"
        :disabled="disabled || i === items.length - 1"
        @click="move(i, i + 1)"
      >
        <ArrowDown :size="17" />
      </button>
    </div>
    <small role="status">{{ notice }}</small>
  </div>
</template>
<style scoped>
.kit-sort > div {
  display: flex;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid var(--line);
  padding: 6px 8px;
}
div[draggable='true'] {
  cursor: grab;
}
span {
  flex: 1;
  overflow-wrap: anywhere;
}
button {
  padding: 10px;
  border-radius: 6px;
  display: flex;
}
button:hover:enabled,
.over {
  background: var(--hover);
  color: var(--primary);
}
button:disabled {
  opacity: 0.35;
}
small,
p {
  color: var(--muted);
}
</style>
