<script setup lang="ts">
import { computed, onUnmounted, reactive, ref, watch } from 'vue'
import { isTauri, invoke } from '@tauri-apps/api/core'
import { version } from '../package.json'
import LocalApps from './LocalApps.vue'
import { brand, palette } from '@kit/design'
import { AppProvider, Button, Switch, Modal, Logo, ElephantCompanion } from '@kit/ui'
import {
  Check,
  Settings2,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen,
  Bell,
  Footprints,
  Eye,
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
const appName = brand.name === '应用模板' ? '桌面应用' : brand.name
const menu = [
  { id: 'settings', name: brand.desktopTitle, icon: Settings2 },
  { id: 'assistant', name: brand.mascotName + ' 小象助手', icon: Sparkles },
  { id: 'about', name: '关于应用', icon: Info },
] as const
const page = ref<string>('settings')
const current = computed(() => menu.find((item) => item.id === page.value)!)
const dock = ref<HTMLElement>()
const pet = ref<{ notify: (text: string) => boolean }>()
const railKey = 'kit.desktop.collapsed'
const narrow = matchMedia('(max-width: 800px)')
const small = ref(narrow.matches)
const resize = () => (small.value = narrow.matches)
narrow.addEventListener('change', resize)
onUnmounted(() => narrow.removeEventListener('change', resize))
const preference = ref<boolean>()
try {
  const value = localStorage.getItem(railKey)
  if (value !== null) preference.value = value === 'true'
} catch {}
const collapsed = computed(() => preference.value ?? small.value)
function setRail(value?: boolean) {
  preference.value = value
  try {
    if (value === undefined) localStorage.removeItem(railKey)
    else localStorage.setItem(railKey, String(value))
  } catch {
    failed.value = true
  }
}
const native = isTauri()
const floating = computed(() => native && settings.desktopPet && settings.companion)
const petError = ref(false)
let queue = Promise.resolve()
function configure(reset = false) {
  if (!native) return
  queue = queue.then(async () => {
    try {
      await invoke('configure_pet', { enabled: floating.value, pinned: settings.pinned, reset })
      petError.value = false
    } catch {
      petError.value = true
    }
  })
}
watch([floating, () => settings.pinned], () => configure(), { immediate: true })
function placePet(desktop: boolean) {
  settings.desktopPet = desktop
  settings.companion = true
}
function command(e: Event) {
  switch ((e as CustomEvent<string>).detail) {
    case 'preferences':
      page.value = 'assistant'
      break
    case 'walk':
      settings.walking = !settings.walking
      break
    case 'pin':
      settings.pinned = !settings.pinned
      break
    case 'toggle':
      settings.companion = !floating.value
      settings.desktopPet = true
      break
    case 'home':
      settings.desktopPet = true
      settings.companion = true
      configure(true)
      break
  }
}
function notify(message: string) {
  if (floating.value) void invoke('pet_notice', { message }).catch(() => (petError.value = true))
  else pet.value?.notify(message)
}
const restored = () => notify('网络连接已恢复')
const offline = () => notify('网络连接已断开')
window.addEventListener('pet-command', command)
window.addEventListener('online', restored)
window.addEventListener('offline', offline)
onUnmounted(() => {
  window.removeEventListener('pet-command', command)
  window.removeEventListener('online', restored)
  window.removeEventListener('offline', offline)
})
function preview() {
  if (floating.value) {
    notify('消息会在这里显示')
    return
  }
  if (collapsed.value) setRail(false)
  settings.companion = true
  previewQueued.value = true
}
const previewQueued = ref(false)
watch(
  [pet, previewQueued, dock],
  ([assistant, queued, area], _, cleanup) => {
    if (!queued || !assistant || !area) return
    function show() {
      if (assistant?.notify('消息会在这里显示')) {
        previewQueued.value = false
        return true
      }
      return false
    }
    if (show()) return
    const observer = new ResizeObserver(() => {
      if (show()) observer.disconnect()
    })
    observer.observe(area)
    cleanup(() => observer.disconnect())
  },
  { flush: 'post' },
)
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
  setRail()
  confirmReset.value = false
}
</script>
<template>
  <AppProvider :dark="dark" :primary="settings.accent" :font-size="settings.large ? 16 : 14">
    <div class="desktop-shell" :class="{ collapsed }">
      <aside>
        <div class="identity">
          <Logo /><b>{{ appName }}</b>
        </div>
        <nav aria-label="桌面导航">
          <button
            v-for="item in menu.slice(0, 2)"
            :key="item.id"
            class="nav-item"
            :title="item.name"
            :aria-label="item.name"
            :aria-current="page === item.id ? 'page' : undefined"
            @click="page = item.id"
          >
            <component :is="item.icon" :size="18" /><span>{{ item.name }}</span>
          </button>
          <LocalApps :accent="settings.accent" :dark="dark" :large="settings.large" />
        </nav>
        <div
          v-if="settings.companion && !floating && !collapsed"
          class="meadow"
          ref="dock"
          aria-hidden="true"
        ></div>
        <button
          class="nav-item about"
          title="关于应用"
          aria-label="关于应用"
          :aria-current="page === 'about' ? 'page' : undefined"
          @click="page = 'about'"
        >
          <Info :size="18" /><span>关于应用</span><small>v{{ version }}</small>
        </button>
      </aside>
      <ElephantCompanion
        v-if="dock && settings.companion && !floating && !collapsed"
        ref="pet"
        :dock="dock"
        v-model:walking="settings.walking"
        @close="settings.companion = false"
      />
      <div class="workspace">
        <header class="desktop-bar">
          <button
            class="rail-toggle"
            :aria-expanded="!collapsed"
            :title="collapsed ? '展开侧栏' : '收起侧栏'"
            :aria-label="collapsed ? '展开侧栏' : '收起侧栏'"
            @click="setRail(!collapsed)"
          >
            <component :is="collapsed ? PanelLeftOpen : PanelLeftClose" :size="18" />
          </button>
          <h1>{{ current.name }}</h1>
          <span v-if="page !== 'about'" role="status" :class="{ failed }"
            ><CircleAlert v-if="failed" :size="15" /><CircleCheck v-else :size="15" />
            {{ failed ? '保存失败，请检查本机存储' : '自动保存至本机' }}
            <button v-if="failed" @click="save">重试</button>
          </span>
          <Button v-if="page === 'settings'" @click="confirmReset = true"
            ><RotateCcw :size="15" />恢复默认</Button
          >
        </header>
        <main :key="page" :class="{ compact: settings.compact }">
          <template v-if="page === 'settings'">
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
          </template>
          <template v-else-if="page === 'assistant'">
            <h2>助手偏好</h2>
            <div v-if="petError" role="alert">
              无法连接桌面小象 <Button @click="configure(true)">重试</Button>
            </div>
            <section class="settings-card">
              <div v-if="native" class="setting-row">
                <Monitor :size="18" />
                <div class="setting-copy">
                  <b>显示位置</b>
                  <p v-if="settings.hints">
                    {{
                      floating ? '关闭主窗口后继续运行，可从托盘退出' : '在应用侧栏或系统桌面显示'
                    }}
                  </p>
                </div>
                <div class="placement">
                  <button :aria-pressed="floating" @click="placePet(true)">桌面</button>
                  <button :aria-pressed="settings.companion && !floating" @click="placePet(false)">
                    侧栏
                  </button>
                  <button :aria-pressed="!settings.companion" @click="settings.companion = false">
                    隐藏
                  </button>
                </div>
              </div>
              <div v-else class="setting-row">
                <Eye :size="18" />
                <div class="setting-copy">
                  <b>显示小象</b>
                  <p v-if="settings.hints">侧栏展开时显示小象</p>
                </div>
                <Switch aria-label="显示小象" v-model:checked="settings.companion" />
              </div>
              <div v-if="floating" class="setting-row">
                <Eye :size="18" />
                <div class="setting-copy">
                  <b>始终置顶</b>
                  <p v-if="settings.hints">显示在其他普通窗口上方</p>
                </div>
                <Button @click="configure(true)">移回主屏幕</Button>
                <Switch aria-label="始终置顶" v-model:checked="settings.pinned" />
              </div>
              <div class="setting-row">
                <Footprints :size="18" />
                <div class="setting-copy">
                  <b>自动散步</b>
                  <p v-if="settings.hints">系统减少动态效果时保持静止</p>
                </div>
                <Switch
                  aria-label="自动散步"
                  :disabled="!settings.companion"
                  v-model:checked="settings.walking"
                />
              </div>
              <div class="setting-row">
                <Bell :size="18" />
                <div class="setting-copy">
                  <b>消息气泡</b>
                  <p v-if="settings.hints">
                    {{ floating ? '右键小象打开快捷菜单' : '在侧栏预览提醒效果' }}
                  </p>
                </div>
                <Button :disabled="!settings.companion" @click="preview">预览提醒</Button>
              </div>
            </section>
          </template>
          <section v-else class="settings-card about-card">
            <Logo />
            <h2>{{ appName }}</h2>
            <p>版本 {{ version }}</p>
          </section>
        </main>
      </div>
    </div>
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
