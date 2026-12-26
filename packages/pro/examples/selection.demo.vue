<script setup lang="ts">
import { ref } from 'vue'
import { TreeSelect, RegionSelect } from '@kit/ui'
const team = ref<string>(),
  area = ref<string[]>([])
const tree = [
  {
    title: '项目组',
    value: 'root',
    children: [
      { title: '研发组', value: 'engineering' },
      { title: '设计组', value: 'design' },
    ],
  },
]
const regions = [
  {
    label: '浙江省',
    value: '33',
    children: [
      {
        label: '杭州市',
        value: '3301',
        children: [
          { label: '西湖区', value: '330106' },
          { label: '上城区', value: '330102' },
        ],
      },
    ],
  },
]
</script>
<template>
  <div class="demo-block">
    <label for="team">所属团队</label>
    <TreeSelect
      id="team"
      v-model:value="team"
      :tree-data="tree"
      tree-default-expand-all
      allow-clear
      show-search
      tree-node-filter-prop="title"
      placeholder="搜索团队"
    />
    <label for="area">所在地区</label>
    <RegionSelect
      id="area"
      v-model:value="area"
      :options="regions"
      allow-clear
      show-search
      placeholder="选择省、市、区"
    />
    <output>{{ team || '未选择团队' }} · {{ area?.join(' / ') || '未选择地区' }}</output>
  </div>
</template>
