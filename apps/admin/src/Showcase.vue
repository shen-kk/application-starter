<script setup lang="ts">
import { computed, defineAsyncComponent, ref, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Button } from '@kit/ui'
import { RotateCcw } from '@lucide/vue'
import { demoFor } from './catalog'
import { usePreferences } from './preferences'
import { menus } from './access'
const prefs = usePreferences()
const route = useRoute(),
  router = useRouter()
const key = route.path.slice(1)
const group = demoFor(key)!
const title = computed(() => menus.value.find((item) => item.key === key)?.title)
const files = import.meta.glob<Component>('../../../packages/pro/examples/*.demo.vue')
const entries = Object.entries(group.examples).map(([id, label]) => ({
  id,
  label,
  view: defineAsyncComponent(files['../../../packages/pro/examples/' + id + '.demo.vue']),
}))
const active = computed(() => entries.find((item) => item.id === route.query.example) ?? entries[0])
const revision = ref(0)
</script>
<template>
  <section class="showcase">
    <div class="bar">
      <div class="choices" role="group" :aria-label="title">
        <button
          v-for="entry in entries"
          :key="entry.id"
          :aria-pressed="active.id === entry.id"
          @click="router.replace({ query: { example: entry.id } })"
        >
          {{ entry.label }}
        </button>
      </div>
      <Button
        class="reset-demo"
        type="text"
        aria-label="重置示例"
        title="重置示例"
        @click="revision++"
        ><RotateCcw :size="14" /><span>重置示例</span></Button
      >
    </div>
    <div class="playground" :class="{ gridDemo: active.id === 'table' }">
      <component
        v-if="active.id === 'table'"
        :is="active.view"
        v-model:compact="prefs.compact"
        :key="active.id + revision"
      />
      <component v-else :is="active.view" :key="active.id + revision" />
    </div>
  </section>
</template>
<style scoped>
.showcase {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  background: var(--surface);
  border-radius: var(--radius);
  border: 1px solid var(--line);
  overflow: hidden;
}
.bar,
.choices,
:deep(.demo-buttons) {
  display: flex;
  align-items: center;
  gap: 10px;
}
:deep(.demo-buttons) {
  flex-wrap: wrap;
}
.bar {
  flex: none;
  justify-content: space-between;
  border-bottom: 1px solid var(--line);
  padding: 0 14px;
}
.choices {
  overflow: auto;
  scrollbar-width: thin;
  gap: 20px;
}
.choices button {
  flex: none;
  min-height: 43px;
  font-weight: 550;
  color: var(--muted);
  border-bottom: 2px solid transparent;
}
.choices button:hover,
.choices button[aria-pressed='true'] {
  color: var(--primary);
}
.choices button[aria-pressed='true'] {
  border-color: currentColor;
}
.reset-demo {
  flex: none;
  color: var(--muted);
}
.playground {
  padding: 16px;
  overflow: auto;
}
.gridDemo {
  display: flex;
  flex-direction: column;
  flex: 1 0 360px;
  padding: 0;
}
@media (max-width: 650px) {
  .bar {
    padding: 0 8px;
    gap: 4px;
  }
  .choices {
    gap: 14px;
  }
  .reset-demo span {
    display: none;
  }
  .reset-demo {
    padding-inline: 6px;
  }
  .playground:not(.gridDemo) {
    padding: 12px;
  }
}
:deep(.demo-block) {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  max-width: 960px;
}
:deep(output) {
  display: block;
  overflow-wrap: anywhere;
  color: var(--muted);
  font-size: 13px;
}
</style>
