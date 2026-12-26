<script setup lang="ts">
import { ref } from 'vue'
import SchemaForm from '@kit/pro/SchemaForm'
import { Button } from '@kit/ui'
const fields = [
  { key: 'kind', label: '通知方式', options: ['站内', '邮件'] },
  {
    key: 'email',
    label: '接收邮箱',
    type: 'email' as const,
    visibleWhen: { key: 'kind', equals: '邮件' },
  },
  { key: 'note', label: '备注', optional: true },
]
const model = ref({ kind: '站内', email: '', note: '' })
const form = ref<InstanceType<typeof SchemaForm>>()
const result = ref('')
function submit() {
  if (form.value?.validate()) result.value = JSON.stringify(form.value.values())
}
</script>
<template>
  <div class="demo-block">
    <SchemaForm v-model="model" :fields="fields" ref="form" @submit="submit" /><Button
      type="primary"
      @click="submit"
      >预览提交数据</Button
    ><output>{{ result }}</output>
  </div>
</template>
