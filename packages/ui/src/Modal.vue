<script setup lang="ts">
import { watch } from 'vue'
import AntModal from 'ant-design-vue/es/modal'
defineOptions({ inheritAttrs: false })
const props = withDefaults(
  defineProps<{ open: boolean; keyboard?: boolean; draggable?: boolean }>(),
  { keyboard: true, draggable: true },
)
const emit = defineEmits<{ 'update:open': [open: boolean]; cancel: [event: Event] }>()
let panel: HTMLElement | undefined
let release: (() => void) | undefined
function resetPosition() {
  release?.()
  panel?.style.removeProperty('--drag-x')
  panel?.style.removeProperty('--drag-y')
  panel = undefined
}
function startDrag(e: PointerEvent) {
  if (
    !props.draggable ||
    !props.open ||
    !e.isPrimary ||
    e.button !== 0 ||
    !(e.target instanceof Element)
  )
    return
  const header = e.target.closest<HTMLElement>('.ant-modal-header')
  const modal = header?.closest<HTMLElement>('.kit-modal')
  if (
    !modal ||
    !header ||
    e.target.closest('input,textarea,button,a,select,[role=button],[contenteditable=true]')
  )
    return
  e.preventDefault()
  release?.()
  panel = modal
  // Read the actual clamped position, including changes caused by viewport resizing.
  const rect = modal.getBoundingClientRect()
  const x = rect.left + rect.width / 2 - document.documentElement.clientWidth / 2
  const y = rect.top + rect.height / 2 - window.innerHeight / 2
  function move(event: PointerEvent) {
    if (event.pointerId !== e.pointerId) return
    modal!.style.setProperty('--drag-x', x + event.clientX - e.clientX + 'px')
    modal!.style.setProperty('--drag-y', y + event.clientY - e.clientY + 'px')
  }
  header.setPointerCapture(e.pointerId)
  header.addEventListener('pointermove', move)
  header.addEventListener('lostpointercapture', end)
  function end() {
    header!.removeEventListener('pointermove', move)
    header!.removeEventListener('lostpointercapture', end)
    if (header!.hasPointerCapture(e.pointerId)) header!.releasePointerCapture(e.pointerId)
    release = undefined
  }
  release = end
}
watch(() => props.draggable, resetPosition)
// The dialog takes focus after its entrance transition. Accept Escape during that gap too.
// Once focus reaches the dialog, Ant handles Escape and stops it from bubbling.
watch(
  () => props.open,
  (open, _, cleanup) => {
    if (!open || typeof window === 'undefined') return
    resetPosition()
    cleanup(() => release?.())
    function dismiss(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || !props.keyboard)
        return
      event.preventDefault()
      emit('update:open', false)
      emit('cancel', event)
    }
    window.addEventListener('keydown', dismiss)
    cleanup(() => window.removeEventListener('keydown', dismiss))
  },
  { immediate: true },
)
</script>
<template>
  <AntModal
    centered
    :mask-closable="false"
    :width="500"
    v-bind="$attrs"
    :open="open"
    :keyboard="keyboard"
    :wrap-props="{ onPointerdown: startDrag }"
    :class="['kit-modal', { 'kit-draggable': draggable }]"
    @update:open="emit('update:open', $event)"
    @cancel="emit('cancel', $event)"
  >
    <template v-for="(_, name) in $slots" #[name]="props"
      ><slot :name="name" v-bind="props || {}"
    /></template>
  </AntModal>
</template>
