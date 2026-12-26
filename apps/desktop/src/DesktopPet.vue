<script setup lang="ts">
import { brand } from '@kit/design'
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { invoke } from '@tauri-apps/api/core'
import { AppProvider } from '@kit/ui'
import actions from '../../../packages/ui/src/elephant-actions.webp'
import steps from '../../../packages/ui/src/elephant-walk.webp'
import seated from '../../../packages/ui/src/elephant-hello.webp'
import { readPreferences, storageKey } from './preferences'

const prefs = ref(readPreferences())
const notice = ref('')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const reduced = ref(motion.matches)
const sync = () => (reduced.value = motion.matches)
let timer = 0,
  clear = 0,
  alive = true
let direction = -1,
  remaining = 2700,
  previous = 0,
  lastAction = 0,
  anchor = 0
let pointer: { x: number; y: number; id: number } | undefined
const dragging = ref(false)
const action = ref('sit')
const mirrored = ref(false)
const frame = ref(0)
const style = computed(() => {
  if (action.value === 'sit')
    return { backgroundImage: 'url(' + seated + ')', backgroundSize: 'contain' }
  const walk = action.value === 'walk'
  const row =
    action.value === 'wave' ? 1 : action.value === 'peek' ? 2 : action.value === 'look' ? 3 : 0
  return {
    backgroundImage: 'url(' + (walk ? steps : actions) + ')',
    backgroundSize: walk ? '1600% 100%' : '2400% 400%',
    backgroundPosition: -frame.value * 100 + 'px ' + -row * 100 + 'px',
    transform: walk && mirrored.value ? 'scaleX(-1)' : 'none',
  }
})
function message(text: string) {
  notice.value = text.slice(0, 56)
  window.clearTimeout(clear)
  clear = window.setTimeout(() => (notice.value = ''), 4800)
}
function changed(e: StorageEvent) {
  if (e.key === storageKey) prefs.value = readPreferences()
}
function incoming(e: Event) {
  message((e as CustomEvent<string>).detail)
}
function down(e: PointerEvent) {
  if (e.button !== 0 || !e.isPrimary) return
  pointer = { x: e.clientX, y: e.clientY, id: e.pointerId }
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function move(e: PointerEvent) {
  if (pointer?.id === e.pointerId && Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) > 4)
    dragging.value = true
}
function release(e: PointerEvent) {
  if (pointer?.id !== e.pointerId) return
  if (!dragging.value && e.type === 'pointerup') message('你好，我是 ' + brand.mascotName + '！拖动我换个位置，右键打开菜单。')
  pointer = undefined
  dragging.value = false
  anchor = 0
}
function menu() {
  remaining = 2300
  lastAction = 1
  action.value = 'wave'
  void invoke('pet_menu')
}
async function tick() {
  if (!alive) return
  const now = performance.now()
  const dt = Math.min(now - previous, 80)
  previous = now
  const enabled = prefs.value.companion && prefs.value.desktopPet
  let delay = 500
  if (enabled) {
    const animate = !reduced.value
    const walking = animate && prefs.value.walking
    const step =
      walking && !pointer && !notice.value && action.value === 'walk' ? direction * dt * 0.052 : 0
    try {
      const [dx, dy, edge] = await invoke<[number, number, boolean]>('pet_step', {
        delta: step,
        drag: dragging.value && pointer ? [pointer.x, pointer.y] : null,
        bubble: !!notice.value,
      })
      anchor += step
      if (edge || Math.abs(anchor) > 225) {
        direction *= -1
        anchor = 0
      }
      const near = Math.hypot(dx, dy) < 145
      if (!animate) action.value = 'sit'
      else if (pointer || notice.value) action.value = 'wave'
      else if (near) action.value = 'look'
      else if (!walking) action.value = 'sit'
      else {
        remaining -= dt
        if (remaining <= 0) {
          if (lastAction === 0) {
            lastAction = 1 + Math.floor(Math.random() * 4)
            remaining = 2400
          } else {
            lastAction = 0
            remaining = 3000 + Math.random() * 2700
          }
        }
        action.value = ['walk', 'swing', 'wave', 'peek', 'look'][lastAction]
      }
      mirrored.value = direction < 0
      frame.value =
        action.value === 'walk'
          ? Math.floor(now / 50) % 16
          : near && action.value === 'look'
            ? (24 + Math.round((6 * dx) / 145)) % 24
            : Math.floor(now / 100) % 24
      delay = dragging.value ? 16 : walking ? 33 : near || notice.value ? 48 : 100
    } catch {
      delay = 500
    }
  }
  if (alive) timer = window.setTimeout(tick, delay)
}
onMounted(() => {
  window.addEventListener('storage', changed)
  window.addEventListener('pet-notice', incoming)
  motion.addEventListener('change', sync)
  void tick()
})
onUnmounted(() => {
  alive = false
  window.clearTimeout(timer)
  window.clearTimeout(clear)
  window.removeEventListener('storage', changed)
  window.removeEventListener('pet-notice', incoming)
  motion.removeEventListener('change', sync)
})
</script>
<template>
  <AppProvider :primary="prefs.accent" :dark="prefs.mode === 'dark'">
    <div class="pet-stage" @contextmenu.prevent="menu">
      <button v-if="notice" class="speech" aria-label="关闭提醒" @click="notice = ''">
        <span role="status">{{ notice }}</span>
      </button>
      <button
        class="sprite"
        aria-label="桌面小象"
        :style="style"
        @pointerdown="down"
        @pointermove="move"
        @pointerup="release"
        @pointercancel="release"
        @lostpointercapture="release"
        @keydown.enter="menu"
      />
    </div>
  </AppProvider>
</template>
<style>
html.pet-window,
html.pet-window body,
html.pet-window #app {
  background: transparent !important;
  overflow: hidden;
  user-select: none;
}
.pet-stage {
  width: 224px;
  height: 176px;
  position: relative;
}
.sprite {
  position: absolute;
  left: 62px;
  top: 68px;
  width: 100px;
  height: 100px;
  cursor: grab;
  touch-action: none;
  background-repeat: no-repeat;
  filter: var(--elephant-tint, brightness(1)) drop-shadow(0 4px 3px #14254725);
}
.sprite:active {
  cursor: grabbing;
}
.speech {
  position: absolute;
  inset: 4px 6px auto;
  min-height: 40px;
  max-height: 62px;
  padding: 8px 12px;
  color: var(--ink);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 15px;
  box-shadow: 0 3px 12px #11234022;
  font-size: 13px;
  line-height: 19px;
  overflow: auto;
  overflow-wrap: anywhere;
}
</style>
