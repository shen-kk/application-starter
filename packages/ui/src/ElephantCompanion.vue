<script setup lang="ts">
import { brand } from '@kit/design'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import actions from './elephant-actions.webp'
import seated from './elephant-hello.webp'
import happy from './elephant-happy.webp'
import steps from './elephant-walk.webp'
const props = withDefaults(
  defineProps<{ dock?: HTMLElement; motion?: boolean; walking?: boolean }>(),
  {
    motion: true,
    walking: true,
  },
)
const emit = defineEmits<{ close: []; 'update:walking': [boolean] }>()
const size = 80
const x = ref(0),
  y = ref(0),
  direction = ref(-1),
  reduced = ref(false),
  hidden = ref(false)
const open = ref(false),
  hover = ref(false),
  dragging = ref(false),
  notice = ref(''),
  paused = ref(!props.walking)
const host = ref<HTMLElement>()
let bounds: DOMRect | undefined
const tucked = ref(false)
let observer: ResizeObserver | undefined
const recent = ref<string[]>([])
const historyOpen = ref(false)
const privateField = ref(false)
const gaze = ref<number>()
let gazeTimer: number | undefined
const gestures = ['swing', 'wave', 'peek', 'look'] as const
const gesture = ref<(typeof gestures)[number]>()
let remaining = 1700,
  lastGesture = -1
const expressive = computed(
  () => props.motion && !reduced.value && !hidden.value && !dragging.value && !tucked.value,
)
const action = computed(() => {
  if (!expressive.value) return
  if (notice.value) return 'wave'
  if (open.value || paused.value) return
  if (privateField.value) return 'cover'
  if (hover.value) return 'wave'
  if (gaze.value !== undefined) return 'follow'
  return gesture.value
})
const poseStyle = computed(() => {
  const row =
    action.value === 'cover'
      ? 2
      : action.value === 'follow'
        ? 3
        : gestures.findIndex((v) => v === action.value)
  const frame = action.value === 'cover' ? 6 : action.value === 'follow' ? gaze.value : undefined
  return {
    backgroundImage: 'url(' + actions + ')',
    backgroundPositionY: -row * size + 'px',
    backgroundPositionX: -(frame ?? 0) * size + 'px',
    animation: frame !== undefined ? 'none' : undefined,
  }
})
function follow(e: PointerEvent) {
  if (
    !expressive.value ||
    paused.value ||
    open.value ||
    notice.value ||
    e.pointerType === 'touch' ||
    hover.value
  )
    return
  const dx = e.clientX - x.value - size / 2,
    dy = e.clientY - y.value - size / 2
  if (dx * dx + dy * dy > 220 * 220) {
    gaze.value = undefined
    return
  }
  gaze.value = (24 + Math.round(6 * Math.max(-1, Math.min(1, dx / 135)))) % 24
  clearTimeout(gazeTimer)
  gazeTimer = window.setTimeout(() => (gaze.value = undefined), 900)
}
function focusChanged() {
  const el = document.activeElement
  privateField.value = el instanceof HTMLInputElement && el.type === 'password'
}
const moving = computed(
  () =>
    !tucked.value &&
    props.motion &&
    !paused.value &&
    !reduced.value &&
    !open.value &&
    !notice.value &&
    !dragging.value &&
    !privateField.value &&
    gaze.value === undefined &&
    !hover.value &&
    !hidden.value,
)
const align = computed(() => ({
  left: Math.max(8 - x.value, Math.min(size / 2 - 104, innerWidth - x.value - 216)) + 'px',
  ...(y.value < 132 ? { top: '100%' } : { bottom: '100%' }),
}))
let timer: number | undefined,
  animation = 0,
  previous = 0,
  anchor = 0,
  drag: { id: number; x: number; y: number; px: number; py: number } | undefined,
  moved = false
let media: MediaQueryList
const limit = (n: number, max: number) => Math.max(0, Math.min(max - size, n))
function place(px: number, py: number) {
  if (bounds) {
    x.value = Math.max(bounds.left, Math.min(bounds.right - size, px))
    y.value = bounds.top
    return
  }
  x.value = limit(px, innerWidth)
  y.value = limit(py, innerHeight)
}
function sync() {
  bounds = props.dock?.getBoundingClientRect()
  tucked.value = !!bounds && (bounds.width < size || bounds.height < size)
  hidden.value = document.hidden
  reduced.value = media.matches
  place(x.value, y.value)
  anchor = limit(anchor, innerWidth)
}
function tick(time: number) {
  if (!moving.value) return
  const dt = previous ? Math.min(time - previous, 60) : 0
  previous = time
  remaining -= dt
  if (remaining <= 0) {
    if (gesture.value) {
      gesture.value = undefined
      remaining = 2100 + Math.random() * 3400
    } else {
      lastGesture =
        (lastGesture + 1 + Math.floor(Math.random() * (gestures.length - 1))) % gestures.length
      gesture.value = gestures[lastGesture]
      remaining = 2400
    }
  }
  if (gesture.value) {
    animation = requestAnimationFrame(tick)
    return
  }
  const min = bounds?.left ?? Math.max(0, anchor - 310),
    max = bounds ? bounds.right - size : Math.min(innerWidth - size, anchor + 310)
  x.value = Math.max(min, Math.min(max, x.value + direction.value * dt * 0.065))
  if (x.value <= min) direction.value = 1
  else if (x.value >= max) direction.value = -1
  animation = requestAnimationFrame(tick)
}
let hoverTimer: number | undefined
function restBriefly() {
  hover.value = true
  clearTimeout(hoverTimer)
  hoverTimer = window.setTimeout(() => (hover.value = false), 1500)
}
function run() {
  cancelAnimationFrame(animation)
  previous = 0
  if (moving.value) animation = requestAnimationFrame(tick)
}
watch(moving, run)
watch(
  () => props.walking,
  (v) => (paused.value = !v),
)
function down(e: PointerEvent) {
  if (e.button !== 0 || !e.isPrimary) return
  moved = false
  drag = { id: e.pointerId, x: x.value, y: y.value, px: e.clientX, py: e.clientY }
  const target = e.currentTarget as HTMLElement
  target.setPointerCapture(e.pointerId)
  dragging.value = true
}
function move(e: PointerEvent) {
  if (!drag || drag.id !== e.pointerId) return
  const dx = e.clientX - drag.px,
    dy = e.clientY - drag.py
  if (Math.hypot(dx, dy) < 5 && !moved) return
  moved = true
  place(drag.x + dx, drag.y + dy)
  anchor = x.value
}
function release() {
  drag = undefined
  dragging.value = false
}
function toggle(event: MouseEvent) {
  if (moved && event.detail) {
    moved = false
    return
  }
  if (notice.value) {
    notice.value = ''
    return
  }
  historyOpen.value = false
  open.value = !open.value
}
function pause() {
  paused.value = !paused.value
  emit('update:walking', !paused.value)
  open.value = false
}
function notify(message: string, ms = 4800) {
  if (tucked.value) return false
  recent.value = [message, ...recent.value].slice(0, 5)
  clearTimeout(timer)
  open.value = false
  notice.value = message
  timer = window.setTimeout(() => (notice.value = ''), ms)
  return true
}
function outside(e: PointerEvent) {
  if (!host.value?.contains(e.target as Node)) open.value = false
}
function dismiss() {
  notice.value = ''
  open.value = false
}
defineExpose({ notify })
onMounted(() => {
  media = matchMedia('(prefers-reduced-motion: reduce)')
  place(innerWidth - size - 16, innerHeight - size - 79)
  anchor = x.value
  watch(
    () => props.dock,
    (el) => {
      observer?.disconnect()
      if (el) {
        observer = new ResizeObserver(sync)
        observer.observe(el)
      }
      sync()
    },
    { immediate: true },
  )

  document.addEventListener('pointermove', follow, { passive: true })
  document.addEventListener('focusin', focusChanged)
  document.addEventListener('focusout', focusChanged)
  focusChanged()
  media.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
  document.addEventListener('pointerdown', outside)
  window.addEventListener('resize', sync)
  run()
})
onUnmounted(() => {
  clearTimeout(hoverTimer)
  clearTimeout(timer)
  cancelAnimationFrame(animation)
  observer?.disconnect()
  clearTimeout(gazeTimer)
  document.removeEventListener('pointermove', follow)
  document.removeEventListener('focusin', focusChanged)
  document.removeEventListener('focusout', focusChanged)
  media.removeEventListener('change', sync)
  document.removeEventListener('visibilitychange', sync)
  document.removeEventListener('pointerdown', outside)
  window.removeEventListener('resize', sync)
})
</script>
<template>
  <div
    v-show="!tucked"
    class="companion"
    ref="host"
    :style="{ transform: 'translate3d(' + x + 'px,' + y + 'px,0)' }"
    @mouseenter="restBriefly"
    @mouseleave="hover = false"
    @keydown.esc="dismiss"
  >
    <button
      class="pet"
      aria-label="小象助手"
      :aria-expanded="open"
      title="点击打开，拖动可移动"
      @pointerdown="down"
      @pointermove="move"
      @lostpointercapture="release"
      @pointercancel="release"
      @click="toggle"
    >
      <span
        v-if="action"
        :key="action"
        :data-action="action"
        class="gesture"
        :style="poseStyle"
      ></span>
      <span
        v-else-if="moving"
        class="walk"
        :style="{
          backgroundImage: 'url(' + steps + ')',
          transform: direction < 0 ? 'scaleX(-1)' : 'none',
        }"
      ></span>
      <img v-else :src="notice || open ? happy : seated" draggable="false" alt="" />
    </button>
    <div v-if="notice || open" class="bubble" :style="align">
      <div v-if="notice" role="status">
        {{ notice }}<button aria-label="关闭消息" @click="dismiss">×</button>
      </div>
      <template v-else>
        <strong>{{ brand.mascotName }} 小象助手</strong>
        <button
          v-if="recent.length"
          :aria-expanded="historyOpen"
          @click="historyOpen = !historyOpen"
        >
          最近消息 · {{ recent.length }}
        </button>
        <ol v-if="historyOpen">
          <li v-for="(message, i) in recent" :key="i">{{ message }}</li>
        </ol>
        <button v-if="motion && !reduced" @click="pause">
          {{ paused ? '继续散步' : '暂停散步' }}
        </button>
        <button @click="emit('close')">隐藏小象</button>
      </template>
    </div>
  </div>
</template>
<style scoped>
.companion {
  position: fixed;
  top: 0;
  left: 0;
  width: 80px;
  height: 80px;
  z-index: 16;
  user-select: none;
}
.pet,
.pet img,
.gesture,
.walk {
  display: block;
  height: 100%;
  width: 100%;
}
.pet {
  touch-action: none;
  cursor: grab;
  filter: var(--elephant-tint, brightness(1)) drop-shadow(0 4px 4px #23396f26);
  border: 0;
  padding: 0;
  background: transparent;
}
.pet:active {
  cursor: grabbing;
}
.walk {
  background-size: 1600% 100%;
  animation: walk 0.8s steps(16) infinite;
}
.gesture {
  background-size: 2400% 400%;
  animation: perform 2.4s steps(23) forwards;
}
@keyframes perform {
  to {
    background-position-x: -1840px;
  }
}
.bubble ol {
  margin: 0;
  padding: 0 10px;
  list-style: none;
  max-height: 100px;
  overflow: auto;
  font-size: 12px;
  overflow-wrap: anywhere;
}
.bubble li {
  padding: 4px 0;
}
@keyframes walk {
  to {
    background-position: -1280px 0;
  }
}
.bubble {
  position: absolute;
  width: 208px;
  max-width: 96vw;
  background: var(--surface, #fff);
  color: var(--ink, #1b263b);
  box-shadow: 0 5px 25px #172b501c;
  border: 1px solid var(--line, #dde4ee);
  padding: 9px;
  border-radius: 14px;
  font-size: 14px;
}
.bubble strong,
.bubble button {
  display: block;
  text-align: left;
  padding: 6px 10px;
  border: 0;
  background: none;
  color: inherit;
  width: 100%;
  border-radius: 7px;
  cursor: pointer;
}
.bubble button:hover {
  background: var(--hover, #eff5ff);
  color: var(--primary, #3264ed);
}
.bubble [role='status'] {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-left: 6px;
  overflow-wrap: anywhere;
  max-height: 108px;
  overflow: auto;
}
.bubble [role='status'] button {
  width: auto;
  font-size: 18px;
}
@media (prefers-reduced-motion: reduce) {
  .walk {
    animation: none;
  }
}
</style>
