<script setup lang="ts">
import { ref } from 'vue'
import { Input, AsyncConfirm, CopyButton } from '@kit/ui'
const text = ref('示例内容')
const fail = ref(false),
  saved = ref('')
async function publish() {
  const value = text.value
  await new Promise((resolve) => setTimeout(resolve, 500))
  if (fail.value) {
    fail.value = false
    throw new Error('模拟失败')
  }
  saved.value = value
}
</script>
<template>
  <section class="demo-block">
    <Input v-model:value="text" aria-label="内容" />
    <div class="demo-buttons">
      <CopyButton :text="text" /><AsyncConfirm
        title="确认发布内容？"
        label="发布内容"
        :disabled="!text.trim()"
        :action="publish"
        >{{ text }}</AsyncConfirm
      >
    </div>
    <label><input type="checkbox" v-model="fail" />模拟一次失败</label>
    <output role="status">{{ saved ? '已发布 ' + saved : '尚未发布' }}</output>
  </section>
</template>
