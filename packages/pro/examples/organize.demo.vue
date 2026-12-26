<script setup lang="ts">
import { ref, computed } from 'vue'
import { Transfer, SortableList } from '@kit/ui'
const data = ['名称', '状态', '创建时间', '负责人'].map((label) => ({ key: label, title: label }))
const keys = ref(['名称', '状态'])
const list = computed({
  get: () => keys.value.map((id) => ({ id, label: id })),
  set: (items) => {
    keys.value = items.map((i) => i.id)
  },
})
</script>
<template>
  <div class="demo-block">
    <div class="panes">
      <Transfer
        v-model:target-keys="keys"
        :titles="['可选列', '显示列']"
        :data-source="data"
        :render="(item) => item.title"
        show-search
      />
    </div>
    <b>显示顺序</b><SortableList v-model="list" />
  </div>
</template>
<style scoped>
.panes {
  min-width: 0;
  overflow-x: auto;
}
.panes :deep(.ant-transfer-list) {
  flex: 1;
  min-width: 150px;
  height: 208px;
}
</style>
