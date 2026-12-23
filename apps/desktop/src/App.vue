<script setup lang="ts">
import { computed, onUnmounted, reactive, ref, watch } from 'vue'
import { brand, palette } from '@kit/design'
import { AppProvider, Button, Switch, Modal, Logo } from '@kit/ui'
import {
  Check,
  CircleCheck,
  CircleAlert,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  Type,
  Rows3,
  Info,
} from '@lucide/vue'
import { defaults, modes, readPreferences, storageKey } from './preferences'

document.title =
  brand.name === '应用模板' ? brand.desktopTitle : brand.name + ' · ' + brand.desktopTitle
const settings = reactive(readPreferences())
const confirmReset = ref(false)
const failed = ref(false)
const system = matchMedia('(prefers-color-scheme: dark)')
const darkSystem = ref(system.matches)
const syncMode = () => {
  darkSystem.value = system.matches
}
system.addEventListener('change', syncMode)
onUnmounted(() => system.removeEventListener('change', syncMode))
const dark = computed(() =>
  settings.mode === 'system' ? darkSystem.value : settings.mode === 'dark',
)
const icons = { light: Sun, dark: Moon, system: Monitor }
const options = [
  { key: 'large', icon: Type, label: '放大文字', hint: '使用更大的正文字号' },
  { key: 'compact', icon: Rows3, label: '紧凑布局', hint: '缩小设置项之间的间距' },
  { key: 'hints', icon: Info, label: '显示说明', hint: '在设置项下方显示简短说明' },
] as const
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(settings))
    failed.value = false
  } catch {
    failed.value = true
  }
}
watch(settings, save)
function reset() {
  Object.assign(settings, defaults)
  confirmReset.value = false
}
</script>
<template>
  <AppProvider :dark="dark" :primary="settings.accent" :font-size="settings.large ? 16 : 14">
    <header class="desktop-bar">
      <div>
        <Logo /><b>{{ brand.name === '应用模板' ? '桌面应用' : brand.name }}</b>
      </div>
      <span role="status" :class="{ failed }"
        ><CircleAlert v-if="failed" :size="15" /><CircleCheck v-else :size="15" />
        {{ failed ? '保存失败，请检查本机存储' : '自动保存至本机' }}
        <button v-if="failed" @click="save">重试</button>
      </span>
    </header>
    <main :class="{ compact: settings.compact }">
      <div class="heading">
        <h1>{{ brand.desktopTitle }}</h1>
        <Button @click="confirmReset = true"><RotateCcw :size="15" />恢复默认</Button>
      </div>
      <section aria-labelledby="appearance">
        <h2 id="appearance">外观</h2>
        <div class="settings-card">
          <div class="mode-options" role="group" aria-label="外观模式">
            <button
              v-for="mode in modes"
              :key="mode.key"
              :aria-pressed="settings.mode === mode.key"
              @click="settings.mode = mode.key"
            >
              <span :class="['mini-window', mode.key]" aria-hidden="true">
                <span class="mini-nav"><i /><i /><i /></span
                ><span class="mini-main"><i /><i /><i /></span>
                <span v-if="settings.mode === mode.key" class="selected"
                  ><Check :size="13" :stroke-width="3"
                /></span>
              </span>
              <span class="mode-title"
                ><component :is="icons[mode.key]" :size="16" />{{ mode.label }}</span
              >
            </button>
          </div>
          <div class="setting-row">
            <b>主题色</b>
            <div role="group" aria-label="主题色" class="colors">
              <button
                v-for="color in new Set(palette)"
                :key="color"
                :style="{ background: color }"
                :aria-label="color"
                :aria-pressed="color === settings.accent"
                @click="settings.accent = color"
              >
                <Check v-if="color === settings.accent" :size="15" :stroke-width="3" />
              </button>
            </div>
          </div>
        </div>
      </section>
      <section aria-labelledby="display">
        <h2 id="display">界面显示</h2>
        <div class="settings-card">
          <div class="setting-row" v-for="option in options" :key="option.key">
            <component :is="option.icon" :size="18" />
            <div class="setting-copy">
              <b>{{ option.label }}</b>
              <p v-if="settings.hints">{{ option.hint }}</p>
            </div>
            <Switch v-model:checked="settings[option.key]" :aria-label="option.label" />
          </div>
        </div>
      </section>
    </main>
    <Modal
      v-model:open="confirmReset"
      title="恢复默认设置"
      ok-text="确认恢复"
      :width="410"
      @ok="reset"
    >
      将重置外观和界面显示偏好，其他本机数据会保留。
    </Modal>
  </AppProvider>
</template>
