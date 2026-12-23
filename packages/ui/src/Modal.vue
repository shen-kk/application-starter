<script setup lang="ts">
import { watch } from 'vue'
import AntModal from 'ant-design-vue/es/modal'
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ open: boolean; keyboard?: boolean }>(), { keyboard: true })
const emit = defineEmits<{ 'update:open': [open: boolean]; cancel: [event: Event] }>()
// The dialog takes focus after its entrance transition. Accept Escape during that gap too.
// Once focus reaches the dialog, Ant handles Escape and stops it from bubbling.
watch(
  () => props.open,
  (open, _, cleanup) => {
    if (!open || typeof window === 'undefined') return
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
    class="kit-modal"
    @update:open="emit('update:open', $event)"
    @cancel="emit('cancel', $event)"
  >
    <template v-for="(_, name) in $slots" #[name]="props"
      ><slot :name="name" v-bind="props || {}"
    /></template>
  </AntModal>
</template>
