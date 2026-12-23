<script setup lang="ts">
import { TriangleAlert } from '@lucide/vue'
import Modal from './Modal.vue'
defineProps<{ title: string; name: string; busy?: boolean; error?: string }>()
const open = defineModel<boolean>('open', { required: true })
defineEmits<{ confirm: [] }>()
</script>
<template>
  <Modal
    v-model:open="open"
    :title="title"
    :width="420"
    ok-text="确认删除"
    cancel-text="取消"
    :closable="!busy"
    :keyboard="!busy"
    :confirm-loading="busy"
    :cancel-button-props="{ disabled: busy }"
    :ok-button-props="{ danger: true }"
    @ok="$emit('confirm')"
  >
    <div class="kit-confirm">
      <span><TriangleAlert :size="21" /></span>
      <div>
        <b>确定删除「{{ name }}」吗？</b>
        <p>删除后无法恢复，请谨慎操作。</p>
      </div>
    </div>
    <div v-if="error" class="kit-error" role="alert">{{ error }}</div>
  </Modal>
</template>
