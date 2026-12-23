<script setup lang="ts">
import { ref } from 'vue'
import SchemaForm from './SchemaForm.vue'
import { Modal, DeleteDialog } from '@kit/ui'
import type { Item } from '@kit/data'
import type { ListSchema } from './index'
const props = defineProps<{
  schema: ListSchema
  kind: 'create' | 'edit' | 'delete'
  row?: Item
  save: (item: Item, create: boolean) => Promise<void>
  remove: (id: string) => Promise<void>
}>()
const { schema, save, remove, kind } = props
const emit = defineEmits<{ close: [] }>()
const editable = schema.fields.filter((f) => f.type !== 'date')
const draft = ref<Item>(
  props.row
    ? { ...props.row }
    : {
        id: crypto.randomUUID(),
        name: '',
        date: new Date().toLocaleString('sv-SE').slice(0, 16),
        status: schema.statuses[0],
      },
)
if (!props.row) for (const f of editable) draft.value[f.key] = f.options?.[0] ?? ''
const form = ref<InstanceType<typeof SchemaForm>>()
const saving = ref(false),
  message = ref('')
async function submit() {
  if (saving.value || (kind !== 'delete' && !form.value?.validate())) return
  saving.value = true
  message.value = ''
  try {
    if (kind === 'delete') await remove(draft.value.id)
    else {
      const item = { ...draft.value }
      for (const f of editable) item[f.key] = item[f.key].trim()
      await save(item, kind === 'create')
    }
    emit('close')
  } catch {
    message.value = '操作失败，请检查连接后重试'
  } finally {
    saving.value = false
  }
}
</script>
<template>
  <DeleteDialog
    v-if="kind === 'delete'"
    open
    :title="'删除' + schema.entity"
    :name="draft.name"
    :busy="saving"
    :error="message"
    @update:open="emit('close')"
    @confirm="submit"
  />
  <Modal
    v-else
    open
    :title="(kind === 'create' ? '新增' : '编辑') + schema.entity"
    :closable="!saving"
    :keyboard="!saving"
    :confirm-loading="saving"
    :cancel-button-props="{ disabled: saving }"
    ok-text="保存"
    cancel-text="取消"
    @cancel="emit('close')"
    @ok="submit"
  >
    <SchemaForm ref="form" v-model="draft" :fields="editable" :disabled="saving" @submit="submit" />
    <div v-if="message" role="alert" class="kit-error">{{ message }}</div>
  </Modal>
</template>
