<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'
import { AppProvider } from '@kit/ui'
import '@kit/design/theme.css'
const params = new URLSearchParams(location.search)
const name = params.get('demo') || 'controls'
const dark = ref(params.get('mode') === 'dark')
const files = import.meta.glob('../../../packages/pro/examples/*.demo.vue')
const Example = defineAsyncComponent(
  files['../../../packages/pro/examples/' + name + '.demo.vue'] ||
    files['../../../packages/pro/examples/controls.demo.vue'],
)
</script>
<template>
  <AppProvider v-if="name !== 'theme'" :dark="dark"
    ><div class="demo-shell"><Example /></div
  ></AppProvider>
  <Example v-else />
</template>
<style>
.demo-shell {
  display: flex;
  flex-direction: column;
  height: 100dvh;
  padding: 14px;
  overflow: auto;
}
.demo-shell > .filterbar {
  max-height: none;
}
.demo-block {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 20px;
  display: grid;
  gap: 12px;
}
.demo-buttons {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.demo-shell output {
  color: var(--muted);
  font-size: 13px;
  overflow-wrap: anywhere;
}
</style>
