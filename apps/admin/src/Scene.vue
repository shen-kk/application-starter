<script setup lang="ts">
import { createPlayer } from './mascotFrames'
import sheet from './elephant-poses.webp'
import idleSheet from './elephant-hd-0.webp'
import hideSheet from './elephant-hd-1.webp'
import peekSheet from './elephant-hd-2.webp'
import petSheet from './elephant-hd-3.webp'
import { inject, ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { usePreferences } from './preferences'
import { Hand, Heart, Sparkles } from '@lucide/vue'
import type { MascotPose } from './mascotPose'
const props = defineProps<{ compact?: boolean; pose?: MascotPose }>()
const prefs = usePreferences()
const accent = inject(
  'kit-accent',
  computed(() => prefs.primary),
)
const host = ref<HTMLButtonElement>(),
  canvas = ref<HTMLCanvasElement>()
const mode = ref<'loading' | 'frames' | 'webgl' | 'error'>('loading')
const ready = computed(() => mode.value === 'webgl' || mode.value === 'frames')
const play = createPlayer()
const cell = ref(0)
const side = ref(0)
const sheets = [idleSheet, hideSheet, peekSheet, petSheet]
const hd = ref(false)
const sprite = computed(() => {
  const n = hd.value ? 4 : 8
  const i = cell.value
  const url = hd.value ? sheets[Math.floor(i / 16)] : sheet
  return {
    backgroundImage: 'url(' + url + ')',
    backgroundSize: n * 100 + '% ' + n * 100 + '%',
    backgroundPosition:
      ((i % n) * 100) / (n - 1) + '% ' + ((Math.floor(i / n) % n) * 100) / (n - 1) + '%',
  }
})
async function preload(url: string) {
  const image = new Image()
  image.src = url
  await image.decode()
}
let fallback = false
const petting = ref(false)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const reduceMotion = ref(reduced.matches)
const paused = reduceMotion
const state = computed<MascotPose>(() => (petting.value ? 'happy' : (props.pose ?? 'idle')))
const captions = {
  idle: '摸摸我的头',
  happy: '好开心呀',
  hide: '我把眼睛捂好啦',
  peek: '就看一眼…',
  oops: '再试一次吧',
}
let api: ReturnType<typeof import('./scene').mountScene> = null
let visible = false,
  disposed = false,
  loading = false,
  frame = 0,
  last = 0,
  x = 0.36,
  y = 0
let timer: number | undefined
let bounds: DOMRect | undefined
function point(e: PointerEvent) {
  if (!visible || !ready.value || !host.value) return
  const box = bounds ?? host.value.getBoundingClientRect()
  const clamp = (v: number) => Math.max(-1, Math.min(1, v))
  x = clamp(((e.clientX - box.left - box.width * 0.5) / box.width) * 1.5)
  y = clamp(((e.clientY - box.top - box.height * 0.43) / box.height) * 1.6)
}
function pet() {
  clearTimeout(timer)
  petting.value = true
  timer = window.setTimeout(() => (petting.value = false), 1850)
}
watch(
  () => props.pose,
  () => {
    petting.value = false
  },
)
function lost() {
  if (!api) return
  fallback = true
  stop()
  void start()
}
function draw(dt: number) {
  if (mode.value === 'frames') cell.value = play(dt, x, state.value)
  else if (api) {
    try {
      if (api.draw(dt, x, y, state.value)) return true
    } catch {
      /* switch to the local sheet */
    }
    lost()
    return false
  }
  return true
}
let sampleStart = 0,
  frames = 0
function tick(now: number) {
  if (api) {
    if (!sampleStart) sampleStart = now
    else frames++
    const duration = now - sampleStart
    if (duration >= 1500) {
      const slow = (frames * 1000) / duration < (props.compact ? 45 : 5)
      sampleStart = now
      frames = 0
      if (slow) {
        lost()
        return
      }
    }
  }
  if (now - last >= (mode.value === 'webgl' ? 1000 / 60 - 1 : 1000 / 32)) {
    if (!draw(Math.min(0.14, (now - last) / 1000))) return
    last = now
  }
  frame = requestAnimationFrame(tick)
}
function sync() {
  sampleStart = frames = 0
  cancelAnimationFrame(frame)
  if (!ready.value || !enabled() || !host.value) return
  bounds = host.value.getBoundingClientRect()
  side.value = Math.min(bounds.width, bounds.height)
  try {
    api?.size()
  } catch {
    lost()
    return
  }
  if (!draw(0)) return
  last = performance.now()
  frame = requestAnimationFrame(tick)
}
function stop() {
  cancelAnimationFrame(frame)
  api?.dispose()
  api = null
  mode.value = 'loading'
}
function enabled() {
  return !disposed && !paused.value && visible && !document.hidden
}
async function start() {
  if (paused.value) {
    stop()
    return
  }
  if (!enabled() || ready.value) {
    sync()
    return
  }
  if (loading) return
  loading = true
  try {
    if (!fallback) {
      try {
        if (canvas.value?.getContext('webgl2', { alpha: true, antialias: true })) {
          const { mountScene } = await import('./scene')
          if (!enabled() || !canvas.value || !host.value) return
          api = mountScene(canvas.value, host.value, !!props.compact, accent.value)
        }
      } catch {
        api = null
      }
      fallback = !api
    }
    if (!api) {
      hd.value = false
      const width = Math.min(host.value?.clientWidth ?? 0, host.value?.clientHeight ?? 0)
      if (width * window.devicePixelRatio > 480) {
        try {
          await preload(idleSheet)
          hd.value = true
          void Promise.all(sheets.slice(1).map(preload)).catch(async () => {
            try {
              await preload(sheet)
              hd.value = false
            } catch {
              /* Keep the loaded idle sheet. */
            }
          })
        } catch {
          await preload(sheet)
        }
      } else await preload(sheet)
      if (!enabled()) return
    }
    mode.value = api ? 'webgl' : 'frames'
  } catch {
    mode.value = 'error'
  } finally {
    loading = false
  }
  sync()
}
function preferenceChanged() {
  reduceMotion.value = reduced.matches
  stop()
  void start()
}
const observer = new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
  void start()
})
function invalidateBounds() {
  bounds = undefined
}
const resize = new ResizeObserver(() => {
  if (ready.value) sync()
})

watch(accent, (color) => api?.setAccent(color))
onMounted(() => {
  observer.observe(host.value!)
  resize.observe(host.value!)
  reduced.addEventListener('change', preferenceChanged)
  document.addEventListener('visibilitychange', start)
  window.addEventListener('pageshow', start)
  window.addEventListener('scroll', invalidateBounds, true)
  window.addEventListener('pointermove', point, { passive: true })
})
onUnmounted(() => {
  disposed = true
  observer.disconnect()
  resize.disconnect()
  reduced.removeEventListener('change', preferenceChanged)
  document.removeEventListener('visibilitychange', start)
  window.removeEventListener('pageshow', start)
  window.removeEventListener('scroll', invalidateBounds, true)
  window.removeEventListener('pointermove', point)
  clearTimeout(timer)
  stop()
})
</script>
<template>
  <button
    ref="host"
    type="button"
    class="visual"
    :class="{ compact, ready }"
    :disabled="!ready"
    aria-label="摸摸小象"
    :data-renderer="paused ? 'paused' : mode"
    :data-pose="state"
    @pointerdown.prevent
    @click="pet"
  >
    <canvas v-show="mode === 'webgl'" ref="canvas" aria-hidden="true" @webglcontextlost="lost" />
    <div
      v-if="mode === 'frames'"
      class="frames"
      aria-hidden="true"
      :style="{
        width: side + 'px',
        height: side + 'px',
        ...sprite,
      }"
    ></div>
    <img v-if="!ready" class="still-mascot" src="./elephant-rest.webp" alt="" />
    <Heart v-if="ready && state === 'happy'" class="heart" fill="currentColor" aria-hidden="true" />
    <span v-if="ready && !compact" class="caption"
      ><component :is="state === 'happy' ? Sparkles : Hand" :size="16" />{{ captions[state] }}</span
    >
  </button>
</template>
<style scoped>
.visual {
  position: relative;
  display: grid;
  place-items: center;
  background: none;
  border: 0;
  width: 100%;
  height: 100%;
  user-select: none;
  cursor: default;
  isolation: isolate;
  outline-offset: -4px;
}
.still-mascot,
.frames {
  filter: var(--elephant-tint, none);
}
.frames {
  position: absolute;

  pointer-events: none;
}
.visual:enabled {
  cursor: pointer;
}
.visual canvas {
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.still-mascot {
  width: 100%;
  object-fit: contain;
  height: 100%;
  position: absolute;
}
.caption {
  position: absolute;
  bottom: -3%;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  letter-spacing: 0.045em;
  color: #37467a;
  border: 1px solid #ffffffbb;
  box-shadow: 0 6px 18px #5d62a212;
  border-radius: 24px;
  padding: 9px 16px;
  background: #ffffffe0;
  white-space: nowrap;
}
.heart {
  position: absolute;
  top: 8%;
  right: 17%;
  color: #ff6e88;
  width: 11%;
  height: 11%;
  transform: rotate(15deg);
  filter: drop-shadow(0 4px 3px #c53f7330);
  animation: pop 0.24s ease-out;
}
@keyframes pop {
  0% {
    transform: translateY(40%) scale(0.2);
  }
  65% {
    transform: rotate(19deg) scale(1.22);
  }
}
@media (max-width: 850px) {
  .caption {
    display: none;
  }
}
</style>
