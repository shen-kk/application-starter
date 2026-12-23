<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase, useData } from 'vitepress'
const props = defineProps<{ name: string; height: number }>()
const { isDark } = useData()
const version = ref(0)
const src = computed(
  () =>
    withBase('/examples.html') +
    '?demo=' +
    props.name +
    '&mode=' +
    (isDark.value ? 'dark' : 'light'),
)
</script>
<template>
  <div class="live-demo">
    <div>
      <b>交互示例</b><button type="button" @click="version++">重置示例</button
      ><a :href="src" target="_blank" rel="noopener">单独打开 ↗</a>
    </div>
    <ClientOnly
      ><iframe :key="version" :src="src" :title="name + ' 交互示例'" :height="height"
    /></ClientOnly>
  </div>
</template>
<style scoped>
.live-demo {
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  overflow: hidden;
  margin: 18px 0;
}
.live-demo > div {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 9px 14px;
  font-size: 13px;
  line-height: 22px;
}
.live-demo b {
  flex: 1;
}
.live-demo a,
.live-demo button {
  color: var(--vp-c-brand-1);
  text-decoration: none;
}
.live-demo iframe {
  display: block;
  width: 100%;
  border: 0;
  border-top: 1px solid var(--vp-c-divider);
}
</style>
