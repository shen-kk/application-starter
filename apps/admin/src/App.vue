<script setup lang="ts">
import { t, english, switchLanguage } from './locale'
import {
  provide,
  nextTick,
  defineAsyncComponent,
  ref,
  computed,
  watch,
  watchEffect,
  onMounted,
  onUnmounted,
} from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  LayoutDashboard,
  ShieldCheck,
  LogOut,
  Sun,
  Moon,
  Settings2,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
  ChevronDown,
  CornerDownLeft,
  SearchX,
  FolderOpen,
  Search,
  X,
  BookOpen,
  Table2,
  SlidersHorizontal,
  Maximize,
  Minimize,
  Menu,
} from '@lucide/vue'
import { demoFor, Blocks } from './catalog'
import { identity, profiles, admin, visibleMenus, permitted, setIdentity } from './access'
import { ElephantCompanion, Toast, AppProvider, Logo, Modal, Input, Popover } from '@kit/ui'
import { brand } from '@kit/design'
import { listStates, type ListState } from '@kit/pro'
import { usePreferences } from './preferences'
const appName = brand.name === '应用模板' ? brand.adminTitle : brand.name
const Settings = defineAsyncComponent(() => import('./Settings.vue'))
const prefs = usePreferences()
const assistant = ref<{ notify: (message: string) => boolean }>()
function saved() {
  const text = '菜单与角色权限已更新'
  if (!assistant.value?.notify(text)) Toast.success(text)
}
function connectionChanged(event: Event) {
  if (route.path === '/login') return
  const text = event.type === 'offline' ? '网络连接已断开，请检查网络' : '网络连接已恢复'
  if (!assistant.value?.notify(text)) Toast.info(text)
}
prefs.$subscribe((_, v) => localStorage.setItem('kit.prefs', JSON.stringify(v)))
watchEffect(() => {
  document.documentElement.dataset.vision = prefs.vision
  document.documentElement.dataset.motion = prefs.animation ? 'on' : 'off'
})
const query = matchMedia('(prefers-color-scheme: dark)')
const systemDark = ref(query.matches),
  dark = computed(() => (prefs.mode === 'system' ? systemDark.value : prefs.mode === 'dark'))
const choosing = ref(false),
  settings = ref(false),
  quick = ref(false),
  term = ref(''),
  mobile = ref(false),
  fullscreen = ref(false)
const setSystem = () => (systemDark.value = query.matches)
const route = useRoute(),
  router = useRouter()
const profile = computed(() => identity.value ?? profiles[0])
const links = computed(() => [
  { key: 'overview', title: t('工作台'), icon: LayoutDashboard },
  ...visibleMenus.value.map((p) => ({
    key: p.key,
    title: demoFor(p.key)?.title === p.title ? t(p.title) : p.title,
    icon: demoFor(p.key)?.icon ?? Table2,
  })),
  ...(admin.value ? [{ key: 'access', title: t('菜单与权限'), icon: ShieldCheck }] : []),
])
const isList = computed(() =>
  visibleMenus.value.some((p) => !demoFor(p.key) && '/' + p.key === route.path),
)
const tableView = computed(() => isList.value || route.path === '/demo-data')
const dock = ref<HTMLElement>()
const current = computed(
  () => links.value.find((n) => route.path === '/' + n.key) ?? links.value[0],
)
const groups = computed(() =>
  [
    {
      key: 'pages',
      title: t('应用页面'),
      icon: FolderOpen,
      items: links.value.filter(
        (n) => n.key !== 'overview' && n.key !== 'access' && !demoFor(n.key),
      ),
    },
    {
      key: 'examples',
      title: t('组件演示'),
      icon: Blocks,
      items: links.value.filter((n) => demoFor(n.key)),
    },
    {
      key: 'system',
      title: t('系统管理'),
      icon: Settings2,
      items: links.value.filter((n) => n.key === 'access'),
    },
  ].filter((g) => g.items.length || g.key === 'system'),
)
const folded = ref<Record<string, boolean>>({})
watch(
  () => route.path,
  () => {
    const group = groups.value.find((g) => g.items.some((n) => n.key === current.value.key))
    if (group) folded.value[group.key] = false
  },
)
const tabs = ref<string[]>(['overview'])
const sessions = new Map<string, ListState>()
provide(listStates, sessions)
const tabBar = ref<HTMLElement>()
const quickInput = ref<{ focus: () => void }>()
const cursor = ref(0)
watch(term, () => {
  cursor.value = 0
  document.getElementById('finder-list')?.scrollTo(0, 0)
})
function moveCursor(step: number) {
  if (!filtered.value.length) return
  cursor.value = (cursor.value + step + filtered.value.length) % filtered.value.length
  nextTick(() =>
    document.querySelector('.results .highlight')?.scrollIntoView({ block: 'nearest' }),
  )
}

const filtered = computed(() => {
  const q = term.value.trim().toLowerCase()
  const items = links.value.map((n) => ({ ...n, to: '/' + n.key, caption: '/' + n.key }))
  if (!q) return items
  return items.flatMap((item) => {
    const group = demoFor(item.key)
    const examples = Object.entries(group?.examples ?? {})
      .filter(
        ([id, label]) =>
          id.includes(q) ||
          label.toLowerCase().includes(q) ||
          (item.to + '?example=' + id).toLowerCase().includes(q),
      )
      .map(([id, label]) => ({
        ...item,
        key: item.key + '/' + id,
        title: label,
        caption: item.title,
        to: item.to + '?example=' + id,
      }))
    return item.title.toLowerCase().includes(q) || item.to.toLowerCase().includes(q)
      ? [item, ...examples]
      : examples
  })
})
watch(
  () => route.path,
  (_, previous) => {
    if (route.path === '/login') {
      document.title = '登录 · ' + appName
      return
    }
    const n = current.value
    if (!route.matched.length) return
    document.title = n.title + ' · ' + appName
    if (!tabs.value.includes(n.key)) tabs.value.push(n.key)
    nextTick(() =>
      tabBar.value
        ?.querySelector('.chosen')
        ?.scrollIntoView({ inline: 'nearest', block: 'nearest' }),
    )
    if (previous && previous !== '/') mobile.value = false
    quick.value = false
  },
  { immediate: true },
)
watch(links, (items) => {
  const keys = items.map((i) => i.key)
  tabs.value = tabs.value.filter((k) => keys.includes(k))
  for (const k of sessions.keys()) if (!keys.includes(k)) sessions.delete(k)
})
function signOut() {
  sessions.clear()
  tabs.value = ['overview']
  mobile.value = false
  quick.value = false
  settings.value = false
  choosing.value = false
  setIdentity(null)
  router.replace('/login')
}
function closeTab(k: string) {
  const i = tabs.value.indexOf(k)
  if (i < 1) return
  sessions.delete(k)
  tabs.value.splice(i, 1)
  if (current.value.key === k) router.push('/' + tabs.value[i - 1])
}
function showSettings() {
  settings.value = true
  mobile.value = false
}
function jumpToResult() {
  if (filtered.value[cursor.value]) {
    router.push(filtered.value[cursor.value].to)
    quick.value = false
  }
}
function showQuick() {
  term.value = ''
  cursor.value = 0
  quick.value = true
  nextTick(() => quickInput.value?.focus())
}
function key(e: KeyboardEvent) {
  if (!identity.value) return
  if (document.querySelector('[role="dialog"]')?.getClientRects().length) return
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    showQuick()
  }
  if (e.key === 'Escape' && !e.defaultPrevented) {
    mobile.value = false
    settings.value = false
    quick.value = false
  }
}
function syncFull() {
  fullscreen.value = !!document.fullscreenElement
}
onMounted(() => {
  window.addEventListener('online', connectionChanged)
  window.addEventListener('offline', connectionChanged)
  query.addEventListener('change', setSystem)
  window.addEventListener('keydown', key)
  document.addEventListener('fullscreenchange', syncFull)
})
onUnmounted(() => {
  window.removeEventListener('online', connectionChanged)
  window.removeEventListener('offline', connectionChanged)
  query.removeEventListener('change', setSystem)
  window.removeEventListener('keydown', key)
  document.removeEventListener('fullscreenchange', syncFull)
})
function toggleFull() {
  if (fullscreen.value) document.exitFullscreen()
  else document.documentElement.requestFullscreen()
}
const docs =
  import.meta.env.VITE_DOCS_URL || (brand.apps.includes('docs') ? 'http://localhost:5174' : '')
</script>
<template>
  <AppProvider
    :dark="dark"
    :primary="prefs.primary"
    :radius="prefs.radius"
    :font-size="prefs.fontSize"
  >
    <RouterView v-if="route.path === '/login'" />
    <div
      v-else-if="identity"
      class="shell"
      :class="{
        mini: prefs.collapsed,
        show: mobile,
        topnav: prefs.layout === 'top',
        raised: prefs.shadow,
      }"
    >
      <div v-if="mobile" class="scrim" @click="mobile = false"></div>
      <aside>
        <RouterLink to="/overview" class="brand"
          ><Logo /><span>{{ appName }}</span></RouterLink
        >
        <nav aria-label="主导航">
          <RouterLink to="/overview" :title="t('工作台')" @click="mobile = false"
            ><LayoutDashboard /><span>{{ t('工作台') }}</span></RouterLink
          >
          <div v-for="g in groups" :key="g.key" class="nav-group">
            <button
              class="group-toggle"
              :aria-expanded="!folded[g.key]"
              :aria-controls="'nav-' + g.key"
              @click="folded[g.key] = !folded[g.key]"
            >
              <component :is="g.icon" /><span>{{ g.title }}</span
              ><ChevronDown />
            </button>
            <div :id="'nav-' + g.key" class="nav-items" :class="{ folded: folded[g.key] }">
              <RouterLink
                v-for="n in g.items"
                :key="n.key"
                :to="'/' + n.key"
                :title="n.title"
                @click="mobile = false"
                ><component :is="n.icon" /><span>{{ n.title }}</span></RouterLink
              >
              <template v-if="g.key === 'system'">
                <button @click="showSettings" :title="t('偏好设置')">
                  <SlidersHorizontal /><span>{{ t('偏好设置') }}</span>
                </button>
                <a v-if="docs" :href="docs" target="_blank" :title="t('开发文档')" rel="noopener"
                  ><BookOpen /><span>{{ t('开发文档') }}</span></a
                >
              </template>
            </div>
          </div>
        </nav>
        <div v-if="tableView && prefs.companion" ref="dock" class="assistant-dock"></div>
        <div class="profile">
          <Popover
            v-model:open="choosing"
            trigger="click"
            :title="profile.name"
            placement="topLeft"
          >
            <template #content>
              <button class="role-option logout" @click="signOut">
                <LogOut :size="15" />{{ t('退出登录') }}
              </button>
            </template>
            <button class="identity" title="账户信息">
              <i>{{ profile.name[0] }}</i><span
                >{{ profile.name }}<small>{{ profile.role }}</small></span
              >
            </button>
          </Popover>
          <button title="系统偏好" class="square" @click="settings = true"><Settings2 /></button>
        </div>
      </aside>
      <div class="content">
        <header>
          <div class="flex items-center gap-3">
            <button
              class="square collapse-button"
              title="切换侧边栏"
              @click="prefs.collapsed = !prefs.collapsed"
            >
              <PanelLeftOpen v-if="prefs.collapsed" /><PanelLeftClose v-else />
            </button>
            <button class="square burger" title="打开菜单" @click="mobile = true"><Menu /></button>
            <span class="crumb">{{
              current.key === 'overview'
                ? '首页'
                : current.key === 'access'
                  ? t('系统管理')
                  : demoFor(current.key)
                    ? t('组件演示')
                    : t('应用页面')
            }}</span><ChevronRight class="crumb" :size="14" /><span>{{ current.title }}</span>
          </div>
          <div class="flex items-center gap-2">
            <button class="quick" :title="t('搜索页面')" @click="showQuick">
              <Search :size="15" /><span>{{ t('搜索页面') }}</span
              ><kbd>⌘ K</kbd>
            </button>
            <button class="square" aria-label="中文 / English" @click="switchLanguage">
              {{ english ? '中' : 'EN' }}
            </button>
            <button
              :title="t('切换主题')"
              class="square"
              @click="prefs.mode = dark ? 'light' : 'dark'"
            >
              <Sun v-if="dark" /><Moon v-else />
            </button>
            <button :title="t('切换全屏')" class="square screen" @click="toggleFull">
              <Minimize v-if="fullscreen" /><Maximize v-else />
            </button>
            <button :title="t('配置外观')" class="square" @click="settings = true">
              <Settings2 />
            </button>
          </div>
        </header>
        <div class="tabs" ref="tabBar" v-if="prefs.tabs">
          <div v-for="t in tabs" :key="t" :class="{ chosen: current.key === t }">
            <RouterLink :to="'/' + t">{{
              links.find((n) => n.key === t)?.title
            }}</RouterLink><button
              v-if="t !== 'overview'"
              :aria-label="'关闭' + links.find((n) => n.key === t)?.title"
              @click="closeTab(t)"
            >
              <X :size="13" />
            </button>
          </div>
        </div>
        <main v-if="permitted(route.path)" :key="route.path" :class="{ 'list-view': isList }">
          <RouterView v-slot="{ Component }"
            ><component
              :is="Component"
              :key="route.path + profile.role"
              v-bind="
                current.key === 'overview'
                  ? { onSettings: showSettings, onSearch: showQuick, docs }
                  : current.key === 'access'
                    ? { onSaved: saved }
                    : !isList
                      ? {}
                      : {
                          compact: prefs.compact,
                          onDensity: () => (prefs.compact = !prefs.compact),
                        }
              "
          /></RouterView>
        </main>
      </div>
      <ElephantCompanion
        v-if="prefs.companion && route.path !== '/overview' && !mobile"
        :key="tableView ? 'docked' : 'free'"
        :dock="tableView ? dock : undefined"
        ref="assistant"
        v-model:walking="prefs.walking"
        @close="prefs.companion = false"
      />
      <div v-if="prefs.watermark" class="watermark">
        <span v-for="i in 48" :key="i">{{ appName }} · {{ profile.name }}</span>
      </div>
    </div>
    <Settings v-if="settings" v-model="settings" />
    <Modal v-model:open="quick" class="page-finder" :width="540">
      <template #title>
        <div class="finder-input">
          <Search :size="20" aria-hidden="true" />
          <Input
            ref="quickInput"
            v-model:value="term"
            autofocus
            allow-clear
            :bordered="false"
            placeholder="输入页面名称或路径"
            :aria-label="t('搜索页面')"
            aria-controls="finder-list"
            role="combobox"
            aria-expanded="true"
            :aria-activedescendant="filtered.length ? 'finder-' + cursor : undefined"
            @keydown.down.prevent="moveCursor(1)"
            @keydown.up.prevent="moveCursor(-1)"
            @pressEnter="jumpToResult"
          />
        </div>
      </template>
      <div class="finder-label" aria-live="polite">
        {{ term.trim() ? '搜索结果' : '可访问页面' }}<span>{{ filtered.length }}</span>
      </div>
      <div class="results" id="finder-list" role="listbox" aria-label="页面">
        <RouterLink
          v-for="(n, index) in filtered"
          :key="n.key"
          :id="'finder-' + index"
          :to="n.to"
          role="option"
          :aria-selected="cursor === index"
          :class="{ highlight: cursor === index }"
          @mousemove="cursor = index"
          @focus="cursor = index"
          @click="quick = false"
        >
          <span class="finder-icon"><component :is="n.icon" :size="16" /></span>
          <b>{{ n.title }}</b><small>{{ n.caption }}</small>
          <CornerDownLeft v-if="cursor === index" :size="15" aria-hidden="true" />
        </RouterLink>
      </div>
      <div v-if="!filtered.length" class="finder-empty">
        <SearchX :size="24" />没有匹配的页面<button @click="showQuick">清空搜索</button>
      </div>
      <template #footer
        ><div class="finder-keys">
          <kbd>↑</kbd><kbd>↓</kbd> 选择 <kbd>Enter</kbd> 打开 <kbd>Esc</kbd> 关闭
        </div></template
      >
    </Modal>
  </AppProvider>
</template>
