<script setup lang="ts">
import { ref } from 'vue'
import { Button } from '@kit/ui'
import SchemaForm from '@kit/pro/SchemaForm'
import type { Field } from '@kit/pro'
const form = ref<InstanceType<typeof SchemaForm>>()
const fields: Field[] = [
  { key: 'name', label: '订单编号' },
  { key: 'email', label: '电子邮箱', type: 'email' },
  { key: 'amount', label: '金额', type: 'money' },
]
const draft = ref({ name: '', email: '', amount: '' })
const saved = ref('')
function submit() {
  if (form.value?.validate()) saved.value = draft.value.name.trim()
}
</script>
<template>
  <div class="demo-block">
    <SchemaForm ref="form" v-model="draft" :fields="fields" @submit="submit" />
    <div class="demo-buttons">
      <Button type="primary" @click="submit">保存</Button>
      <output v-if="saved">上次通过校验的订单为 {{ saved }}</output>
    </div>
  </div>
</template>
