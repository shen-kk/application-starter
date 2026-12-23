<script setup lang="ts">
import { ref } from 'vue'
import { Check, Download, Upload } from '@lucide/vue'
import { Button, Drawer, Switch, Select } from '@kit/ui'
import { palette } from '@kit/design'
import { usePreferences, decode, defaults } from './preferences'
const prefs = usePreferences()
const settings = defineModel<boolean>({ required: true })
function download() {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(prefs.$state, null, 2)], { type: 'application/json' }),
  )
  a.download = 'preferences.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1500)
}
const file = ref<HTMLInputElement>(),
  importError = ref('')
async function loadConfig() {
  const f = file.value?.files?.[0]
  if (!f) return
  try {
    prefs.$patch(decode(await f.text()))
    importError.value = ''
  } catch {
    importError.value = '无法导入，请选择本应用导出的配置文件'
  }
  if (file.value) file.value.value = ''
}
function reset() {
  prefs.$patch({ ...defaults })
  importError.value = ''
}
</script>
<template>
  <Drawer v-model:open="settings" title="偏好设置" width="min(384px, 100vw)">
    <div class="prefs">
      <h3>外观模式</h3>
      <div class="flex gap-2">
        <Button
          v-for="(label, m) in { light: '浅色', dark: '深色', system: '跟随系统' }"
          :key="m"
          :type="prefs.mode === m ? 'primary' : 'default'"
          @click="prefs.mode = m"
          >{{ label }}</Button
        >
      </div>
      <h3>主题色</h3>
      <div class="flex gap-3">
        <button
          v-for="c in palette"
          :key="c"
          :style="{ background: c }"
          class="swatch"
          :aria-label="c"
          @click="prefs.primary = c"
        >
          <Check v-if="prefs.primary === c" :size="15" />
        </button>
      </div>
      <h3>组件与布局</h3>
      <label
        >界面圆角<Select
          v-model:value="prefs.radius"
          :options="[0, 6, 12, 18].map((value) => ({ value, label: value + ' px' }))"
      /></label>
      <label
        >正文字号<Select
          v-model:value="prefs.fontSize"
          :options="[13, 14, 15, 16].map((value) => ({ value, label: value + ' px' }))"
      /></label>
      <label
        >导航布局<Select
          v-model:value="prefs.layout"
          :options="[
            { value: 'side', label: '侧边' },
            { value: 'top', label: '顶部' },
          ]"
      /></label>
      <label
        >视觉辅助<Select
          v-model:value="prefs.vision"
          :options="[
            { value: 'default', label: '标准' },
            { value: 'gray', label: '灰度' },
            { value: 'contrast', label: '强对比' },
          ]"
      /></label>
      <label>卡片阴影<Switch v-model:checked="prefs.shadow" /></label>
      <label>页面动效<Switch v-model:checked="prefs.animation" /></label>
      <label>紧凑表格<Switch v-model:checked="prefs.compact" /></label>
      <label>显示标签栏<Switch v-model:checked="prefs.tabs" /></label>
      <label>页面水印<Switch v-model:checked="prefs.watermark" /></label>
      <h3>配置管理</h3>
      <input type="file" accept=".json" hidden ref="file" @change="loadConfig" />
      <div class="flex gap-2">
        <Button @click="download"><Download :size="14" />导出</Button
        ><Button @click="file?.click()"><Upload :size="14" />导入</Button
        ><Button @click="reset">恢复默认</Button>
      </div>
      <div role="alert">{{ importError }}</div>
    </div></Drawer
  >
</template>
