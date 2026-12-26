<script setup lang="ts">
import { computed } from 'vue'
import { t, english } from './locale'
import {
  CalendarDays,
  ShieldCheck,
  SlidersHorizontal,
  Search,
  BookOpen,
  ArrowUpRight,
  Table2,
} from '@lucide/vue'
import { demoFor } from './catalog'
import { admin, identity, visibleMenus } from './access'
import { usePreferences } from './preferences'
import { palette } from '@kit/design'
import { Check, Monitor, Moon, Sun } from '@lucide/vue'
const prefs = usePreferences()
const modes = [
  { key: 'light', label: '浅色', icon: Sun },
  { key: 'dark', label: '深色', icon: Moon },
  { key: 'system', label: '跟随系统', icon: Monitor },
]
import Scene from './Scene.vue'
defineProps<{ docs: string }>()
defineEmits(['settings', 'search'])
const date = computed(() =>
  new Intl.DateTimeFormat(english.value ? 'en' : 'zh-CN', {
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  }).format(new Date()),
)
</script>
<template>
  <div class="dashboard">
    <section class="welcome">
      <div>
        <p><CalendarDays :size="16" />{{ date }}</p>
        <h1>{{ english ? 'Welcome, ' : '欢迎回来，' }}{{ identity?.name }}</h1>
        <span>{{ identity?.role }}</span>
      </div>
      <div class="art"><Scene compact /></div>
    </section>
    <h2>{{ t('快捷入口') }}</h2>
    <div class="actions">
      <RouterLink v-if="admin" to="/access"
        ><ShieldCheck />
        <div>
          {{ t('菜单与权限') }}
          <p>{{ t('配置导航和角色授权') }}</p>
        </div>
        <ArrowUpRight
      /></RouterLink>
      <button @click="$emit('settings')">
        <SlidersHorizontal />
        <div>
          {{ t('偏好设置') }}
          <p>{{ t('主题、布局与显示方式') }}</p>
        </div>
        <ArrowUpRight />
      </button>
      <button @click="$emit('search')">
        <Search />
        <div>
          {{ t('搜索页面') }}
          <p>{{ t('按名称或路径查找') }}</p>
        </div>
        <ArrowUpRight />
      </button>
      <a v-if="docs" :href="docs" target="_blank" rel="noopener"
        ><BookOpen />
        <div>
          {{ t('开发文档') }}
          <p>{{ t('组件用法和开发指南') }}</p>
        </div>
        <ArrowUpRight
      /></a>
    </div>
    <template v-if="visibleMenus.length">
      <h2>{{ visibleMenus.every((item) => demoFor(item.key)) ? t('组件演示') : t('应用页面') }}</h2>
      <div class="actions">
        <RouterLink v-for="item in visibleMenus" :key="item.key" :to="'/' + item.key"
          ><component :is="demoFor(item.key)?.icon ?? Table2" />
          <div>
            {{ t(item.title) }}
            <p v-if="demoFor(item.key)">
              {{ Object.values(demoFor(item.key)!.examples).slice(0, 2).join('、') }}
            </p>
          </div>
          <ArrowUpRight
        /></RouterLink>
      </div>
    </template>
    <section class="appearance">
      <div class="appearance-title">
        <h2>{{ t('工作台外观') }}</h2>
        <button @click="$emit('settings')">{{ t('更多设置') }} <ArrowUpRight :size="15" /></button>
      </div>
      <div class="controls">
        <div>
          <h3>{{ t('外观模式') }}</h3>
          <div class="modes">
            <button
              v-for="item in modes"
              :key="item.key"
              :aria-pressed="prefs.mode === item.key"
              @click="prefs.mode = item.key"
            >
              <component :is="item.icon" :size="16" />{{ t(item.label) }}
            </button>
          </div>
        </div>
        <div>
          <h3>{{ t('主题色') }}</h3>
          <div class="colors">
            <button
              v-for="(color, i) in palette"
              :key="color"
              :style="{ '--chip': color }"
              :aria-label="'使用主题色 ' + (i + 1)"
              :aria-pressed="prefs.primary === color"
              @click="prefs.primary = color"
            >
              <Check v-if="prefs.primary === color" :size="15" />
            </button>
          </div>
        </div>
        <div class="layouts">
          <h3>{{ t('导航布局') }}</h3>
          <div class="modes">
            <button
              v-for="(label, key) in { side: '侧边', top: '顶部' }"
              :key="key"
              :aria-pressed="prefs.layout === key"
              @click="prefs.layout = key"
            >
              <i :class="key" />{{ t(label) }}
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
<style scoped>
.dashboard {
  container-type: inline-size;
}
.welcome,
.actions > * {
  display: flex;
  align-items: center;
  background: var(--surface);
  border-radius: var(--radius);
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
}
.welcome {
  position: relative;
  overflow: hidden;
  min-height: clamp(176px, 17cqw, 226px);
  padding: 3.5cqw;
  background:
    radial-gradient(
      ellipse 42% 140% at 78% 100%,
      color-mix(in srgb, var(--primary) 18%, transparent),
      transparent
    ),
    linear-gradient(110deg, var(--surface) 28%, var(--accent-bg));
}
.art {
  position: absolute;
  right: 4%;
  width: 34%;
  height: 100%;
}
h1 {
  font-weight: 650;
  font-size: clamp(19px, 3cqw, 32px);
  margin: 14px 0;
}
.welcome span {
  background: var(--accent-bg);
  color: var(--primary);
  border-radius: 6px;
  padding: 5px 10px;
  font-size: 13px;
}
h2 {
  font-size: 17px;
  font-weight: 600;
  margin: 16px 0 10px;
}
p {
  display: flex;
  gap: 8px;
  align-items: center;
  color: var(--muted);
  font-size: 13px;
  font-weight: 400;
}
.actions {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 218px), 1fr));
  gap: 10px;
}
.actions > * {
  text-align: left;
  padding: 15px 14px;
  gap: 13px;
  font-weight: 600;
  font-size: 15px;
  overflow-wrap: anywhere;
}
.actions > *:hover {
  border-color: var(--primary);
  color: var(--primary);
}
.actions p {
  margin-top: 5px;
}
.actions svg:first-child {
  flex: none;
  color: var(--primary);
  background: var(--accent-bg);
  padding: 10px;
  width: 44px;
  height: 44px;
  border-radius: var(--radius);
}
.actions svg:last-child {
  margin-left: auto;
  color: var(--subtle);
  width: 16px;
  flex: none;
}
@container (max-width:560px) {
  .welcome {
    min-height: 160px;
  }
  .art {
    right: 0;
    width: 40%;
  }
  .actions {
    gap: 10px;
  }
  .actions > * {
    padding: 14px;
  }
}

.actions > * {
  position: relative;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 10px;
  padding: 20px;
}
.actions svg:last-child {
  position: absolute;
  right: 16px;
  top: 16px;
}
.actions svg:first-child {
  background: color-mix(in srgb, currentColor 10%, var(--surface));
}
.actions button:first-of-type svg:first-child {
  color: var(--purple);
}
.actions button:nth-of-type(2) svg:first-child {
  color: var(--good);
}
.actions a[target] svg:first-child {
  color: var(--warn);
}
.actions > *:hover {
  box-shadow: 0 6px 16px color-mix(in srgb, var(--primary) 9%, transparent);
}
.appearance {
  margin-top: 12px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 14px 16px;
}
.appearance-title,
.appearance button,
.modes,
.colors {
  display: flex;
  align-items: center;
  gap: 6px;
}
.appearance-title {
  justify-content: space-between;
}
.appearance h2 {
  margin: 0;
}
.appearance-title button {
  font-size: 13px;
  color: var(--primary);
}
.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 24px 40px;
  margin-top: 12px;
}
.controls > div {
  flex: 1;
}
h3 {
  font-size: 13px;
  color: var(--muted);
  margin-bottom: 10px;
}
.modes {
  background: var(--bg);
  border-radius: 8px;
  padding: 4px;
  gap: 2px;
}
.modes button {
  flex: 1;
  justify-content: center;
  white-space: nowrap;
  padding: 7px 10px;
  border-radius: 6px;
  font-size: 13px;
}
.modes button:hover,
.modes button[aria-pressed='true'] {
  color: var(--primary);
  background: var(--surface);
}
.modes button[aria-pressed='true'] {
  box-shadow: 0 1px 4px #14244618;
}
.colors {
  height: 42px;
  gap: 12px;
}
.colors button {
  background: var(--chip);
  color: white;
  width: 29px;
  height: 29px;
  border-radius: 50%;
  justify-content: center;
}
.colors button[aria-pressed='true'],
.colors button:hover {
  outline: 2px solid var(--chip);
  outline-offset: 2px;
}
i {
  width: 18px;
  height: 14px;
  border: 1px solid currentColor;
  border-radius: 3px;
}
i.side {
  border-left-width: 6px;
}
i.top {
  border-top-width: 5px;
}
@media (max-width: 800px) {
  .layouts {
    display: none;
  }
}
@container (max-width:560px) {
  .appearance {
    padding: 16px;
  }
  .modes button {
    padding-inline: 4px;
  }
  .actions > * {
    padding: 16px;
  }
  .controls {
    gap: 10px;
  }
  .colors {
    gap: 8px;
    flex-wrap: wrap;
    height: auto;
  }
}
@container (max-width:330px) {
  .modes svg {
    display: none;
  }
}
</style>
