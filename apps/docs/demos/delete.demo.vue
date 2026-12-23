<script setup lang="ts">
import { ref } from 'vue'
import { Button, DeleteDialog } from '@kit/ui'
const open = ref(false)
const deleted = ref(false)
function confirm() {
  deleted.value = true
  open.value = false
}
</script>
<template>
  <Button v-if="!deleted" danger @click="open = true">删除记录</Button>
  <output v-else>已删除演示记录。点击重置示例可恢复。</output>
  <DeleteDialog v-model:open="open" title="删除记录" name="周会记录" @confirm="confirm" />
</template>
