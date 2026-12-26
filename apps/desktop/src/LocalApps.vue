<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch, reactive } from 'vue'
import { PanelsTopLeft, ArrowLeft } from '@lucide/vue'
import { Button } from '@kit/ui'
import { localApps } from './localApps'
const props = defineProps<{ dark: boolean; accent: string; large: boolean }>()
const active = ref('')
const sessions = reactive(
  new Map<string, { src: string; state: 'loading' | 'ready' | 'failed'; slow: boolean }>(),
)
const frames = new Map<string, HTMLIFrameElement>()
const timers = new Map<string, number[]>()
function stop(id: string) {
  timers.get(id)?.forEach(clearTimeout)
  timers.delete(id)
}
function load(id: string) {
  if (sessions.has(id)) return
  const app = localApps.find((a) => a.id === id)
  if (!app) return
  const query = new URLSearchParams({
    dark: props.dark ? '1' : '0',
    accent: props.accent,
    large: props.large ? '1' : '0',
    v: app.version,
  })
  sessions.set(id, { src: '/local/' + id + '/index.html?' + query, state: 'loading', slow: false })
  const session = sessions.get(id)!
  timers.set(id, [
    window.setTimeout(() => (session.slow = true), 150),
    window.setTimeout(() => (session.state = 'failed'), 8000),
  ])
}
function theme(id: string) {
  frames.get(id)?.contentWindow?.postMessage({ type: 'kit.theme', ...props }, location.origin)
}
function receive(event: MessageEvent) {
  const id = event.data?.id
  const session = sessions.get(id)
  if (
    !session ||
    event.origin !== location.origin ||
    event.source !== frames.get(id)?.contentWindow ||
    event.data?.type !== 'kit.ready'
  )
    return
  stop(id)
  session.state = 'ready'
  theme(id)
}
watch(
  () => [props.dark, props.large, props.accent],
  () => sessions.forEach((_, id) => theme(id)),
)
function close() {
  const id = active.value
  active.value = ''
  if (!localApps.find((a) => a.id === id)?.keepAlive) {
    stop(id)
    sessions.delete(id)
  }
}
function retry(id: string) {
  sessions.delete(id)
  load(id)
}
function open(id: string) {
  load(id)
  active.value = id
}
let timer: number
onMounted(() => {
  window.addEventListener('message', receive)
  timer = window.setTimeout(() => {
    const first = localApps.find((a) => a.preload)
    if (first) load(first.id)
  }, 350)
})
onUnmounted(() => {
  window.removeEventListener('message', receive)
  clearTimeout(timer)
  timers.forEach((_, id) => stop(id))
})
</script>
<template>
  <section v-if="localApps.length" aria-label="本地应用" class="local-menu">
    <h2>本地应用</h2>
    <div>
      <button
        v-for="item in localApps"
        :key="item.id"
        class="nav-item"
        :title="item.name"
        :aria-label="item.name"
        @click="open(item.id)"
      >
        <PanelsTopLeft :size="18" /><span>{{ item.name }}</span>
      </button>
    </div>
    <Teleport to="body">
      <dialog
        v-for="[id, s] in sessions"
        :key="id"
        :ref="
          (el) => {
            const d = el as HTMLDialogElement | null
            if (d && active === id && !d.open) d.showModal()
            else if (d && active !== id && d.open) d.close()
          }
        "
        class="local-view"
        :aria-label="localApps.find((a) => a.id === id)?.name"
        @cancel.prevent="close"
      >
        <header>
          <Button type="text" @click="close"><ArrowLeft :size="16" />返回</Button
          ><b>{{ localApps.find((a) => a.id === id)?.name }}</b>
        </header>
        <iframe
          v-if="s.state !== 'failed'"
          :ref="
            (el) => {
              if (el) frames.set(id, el as HTMLIFrameElement)
              else frames.delete(id)
            }
          "
          :src="s.src"
          :title="localApps.find((a) => a.id === id)?.name"
          :style="{ visibility: s.state === 'ready' ? 'visible' : 'hidden' }"
        />
        <div v-if="s.state === 'loading' && s.slow" role="status" class="waiting">正在打开…</div>
        <div v-if="s.state === 'failed'" class="waiting">
          应用未能启动<Button @click="retry(id)">重新打开</Button>
        </div>
      </dialog>
    </Teleport>
  </section>
</template>
<style scoped>
.local-view {
  padding: 0;
  border: 0;
  max-width: none;
  max-height: none;
  width: 100%;
  height: 100%;
  background: var(--surface);
  color: inherit;
}
header {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 56px;
  padding: 0 16px;
  border-bottom: 1px solid var(--line);
}
iframe {
  border: 0;
  display: block;
  width: 100%;
  height: calc(100% - 56px);
}
.waiting {
  position: absolute;
  inset: 56px 0 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
}
.waiting:before {
  content: '';
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid var(--line);
  border-top-color: var(--primary);
}
@media (prefers-reduced-motion: no-preference) {
  [role='status']:before {
    animation: spin 0.9s linear infinite;
  }
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
