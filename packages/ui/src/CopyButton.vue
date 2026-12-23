<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue'
import { Copy, Check, RotateCw } from '@lucide/vue'
const props = defineProps<{ text: string; disabled?: boolean }>()
const state = ref<'idle' | 'pending' | 'success' | 'error'>('idle')
const labels = { idle: '复制', pending: '复制中', success: '已复制', error: '复制失败，重试' }
let timer: number | undefined
async function copy() {
  window.clearTimeout(timer)
  state.value = 'pending'
  try {
    await navigator.clipboard.writeText(props.text)
    state.value = 'success'
  } catch {
    state.value = 'error'
  }
  timer = window.setTimeout(() => (state.value = 'idle'), 2200)
}
onBeforeUnmount(() => window.clearTimeout(timer))
</script>
<template>
  <button
    type="button"
    class="kit-copy"
    aria-live="polite"
    :disabled="disabled || !text || state === 'pending'"
    @click="copy"
  >
    <component
      :is="state === 'success' ? Check : state === 'error' ? RotateCw : Copy"
      :size="15"
    />{{ labels[state] }}
  </button>
</template>
<style scoped>
.kit-copy {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 6px;
  color: var(--primary);
  white-space: nowrap;
}
.kit-copy:enabled:hover {
  background: var(--hover);
}
.kit-copy:enabled:active {
  background: var(--line);
}
.kit-copy:disabled {
  opacity: 0.55;
}
</style>
