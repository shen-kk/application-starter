<script setup lang="ts">
import { ref } from 'vue'
import Button from 'ant-design-vue/es/button'
import Modal from './Modal.vue'
const props = defineProps<{
  title: string
  action: () => Promise<unknown>
  disabled?: boolean
  label: string
  danger?: boolean
}>()
const emit = defineEmits(['success'])
const open = ref(false),
  pending = ref(false),
  failed = ref(false)
function ask() {
  failed.value = false
  open.value = true
}
async function submit() {
  if (pending.value || props.disabled) return
  pending.value = true
  failed.value = false
  try {
    await props.action()
    open.value = false
    emit('success')
  } catch {
    failed.value = true
  } finally {
    pending.value = false
  }
}
</script>
<template>
  <Button :danger="danger" :disabled="disabled" @click="ask">{{ label }}</Button>
  <Modal
    v-model:open="open"
    :title="title"
    :ok-text="failed ? '重试' : label"
    :keyboard="!pending"
    :closable="!pending"
    :confirm-loading="pending"
    :cancel-button-props="{ disabled: pending }"
    :ok-button-props="{ danger, disabled }"
    @ok="submit"
  >
    <slot />
    <p v-if="failed" role="alert" style="color: var(--bad)">操作失败，请重试。</p>
  </Modal>
</template>
