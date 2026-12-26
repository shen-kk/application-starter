<script setup lang="ts">
import { ref } from 'vue'
import { Button, Input, Modal } from '@kit/ui'
const open = ref(false)
const name = ref('春季计划')
const draft = ref('')
function edit() {
  draft.value = name.value
  open.value = true
}
function save() {
  name.value = draft.value.trim()
  open.value = false
}
</script>
<template>
  <div class="demo-buttons"><Button type="primary" @click="edit">编辑名称</Button>{{ name }}</div>
  <Modal
    v-model:open="open"
    title="编辑名称"
    ok-text="保存"
    :ok-button-props="{ disabled: !draft.trim() }"
    @ok="save"
  >
    <Input v-model:value="draft" aria-label="名称" />
  </Modal>
</template>
