<script setup lang="ts">
import { ref } from 'vue'
import { Check, Download, Upload, Sun, Moon, Monitor, RotateCcw } from '@lucide/vue'
import { Button, Drawer, Switch, Select, Toast } from '@kit/ui'
import { brand, palette } from '@kit/design'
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
    Toast.success('偏好设置已导入')
    importError.value = ''
  } catch {
    importError.value = '无法导入，请选择本应用导出的配置文件'
  }
  if (file.value) file.value.value = ''
}
function reset() {
  prefs.$patch({ ...defaults })
  Toast.success('已恢复默认设置')
  importError.value = ''
}
</script>
<template>
  <Drawer v-model:open="settings" title="偏好设置" width="min(406px, 100vw)">
    <div class="prefs">
      <h3>外观模式</h3>
      <div class="picks">
        <button
          v-for="(label, m) in { light: '浅色', dark: '深色', system: '跟随系统' }"
          :key="m"
          :aria-pressed="prefs.mode === m"
          @click="prefs.mode = m"
        >
          <component :is="{ light: Sun, dark: Moon, system: Monitor }[m]" :size="20" />{{ label }}
        </button>
      </div>
      <h3>
        主题色 <small>{{ prefs.primary.toUpperCase() }}</small>
      </h3>
      <div class="flex gap-3">
        <button
          v-for="c in palette"
          :key="c"
          :style="{ background: c }"
          class="swatch"
          :aria-pressed="prefs.primary === c"
          :aria-label="c"
          @click="prefs.primary = c"
        >
          <Check v-if="prefs.primary === c" :size="15" />
        </button>
      </div>
      <h3>导航布局</h3>
      <div class="picks">
        <button
          v-for="(label, k) in { side: '侧边导航', top: '顶部导航' }"
          :key="k"
          :aria-pressed="prefs.layout === k"
          @click="prefs.layout = k"
        >
          <i :class="k"></i>{{ label }}
        </button>
      </div>
      <h3>界面细节</h3>
      <div class="options">
        <div
          class="choice"
          v-for="(values, k) in { radius: [0, 6, 12, 18], fontSize: [13, 14, 15, 16] }"
          :key="k"
        >
          <span>{{ k === 'radius' ? '界面圆角' : '正文字号' }}</span>
          <div class="segments">
            <button
              v-for="v in values"
              :key="v"
              :aria-pressed="prefs[k] === v"
              @click="prefs[k] = v"
            >
              {{ v }}
            </button>
          </div>
        </div>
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
      </div>
      <h3>{{ brand.mascotName }} 小象助手</h3>
      <div class="options">
        <label>内页显示悬浮小象<Switch v-model:checked="prefs.companion" /></label>
        <label
          >自动散步<Switch v-model:checked="prefs.walking" :disabled="!prefs.companion"
        /></label>
      </div>
      <input type="file" accept=".json" hidden ref="file" @change="loadConfig" />
      <div role="alert">{{ importError }}</div>
    </div>
    <template #footer
      ><div class="pref-actions">
        <Button @click="reset"><RotateCcw :size="14" />恢复默认</Button
        ><Button @click="file?.click()"><Upload :size="14" />导入</Button
        ><Button @click="download"><Download :size="14" />导出</Button>
      </div></template
    >
  </Drawer>
</template>
<style scoped>
.prefs h3 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
small {
  color: var(--muted);
  font-weight: 400;
  letter-spacing: 0.04em;
}
.picks,
.pref-actions,
.choice,
.segments {
  display: flex;
  align-items: center;
  gap: 8px;
}
.picks button {
  display: grid;
  justify-items: center;
  gap: 7px;
  flex: 1;
  font-size: 13px;
  padding: 13px 2px;
  border-radius: 10px;
  color: var(--muted);
  border: 1px solid var(--line);
}
.picks button:hover,
.segments button:hover {
  color: var(--primary);
}
.picks button[aria-pressed='true'] {
  border-color: var(--primary);
  color: var(--primary);
  background: color-mix(in srgb, var(--primary) 7%, var(--surface));
}
.picks i {
  width: 62px;
  height: 36px;
  background: var(--line);
  border: 3px solid var(--surface);
  box-shadow: 0 0 0 1px var(--line);
  border-radius: 5px;
}
.picks .side {
  border-left: 15px solid currentColor;
}
.picks .top {
  border-top: 9px solid currentColor;
}
.swatch {
  width: 32px;
  height: 32px;
  border-radius: 11px;
}
.swatch[aria-pressed='true'] {
  outline: 2px solid var(--primary);
  outline-offset: 3px;
}
.options {
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 12px;
}
.options > * + * {
  border-top: 1px solid var(--line);
}
.choice {
  height: 52px;
  justify-content: space-between;
}
.segments {
  padding: 3px;
  background: var(--bg);
  border-radius: 8px;
  gap: 0;
}
.segments button {
  width: 34px;
  height: 27px;
  color: var(--muted);
  font-size: 13px;
}
.segments button[aria-pressed='true'] {
  background: var(--surface);
  box-shadow: 0 1px 4px #09193919;
  border-radius: 6px;
  color: var(--primary);
  font-weight: 600;
}
.pref-actions {
  flex-wrap: wrap;
  padding-block: 5px;
}
.pref-actions button:first-child {
  margin-right: auto;
}
[role='alert'] {
  color: var(--bad);
}
@media (prefers-reduced-motion: no-preference) {
  :root[data-motion='on'] .prefs button {
    transition:
      background-color 0.22s ease,
      border-color 0.22s ease,
      color 0.22s ease;
  }
}
</style>
