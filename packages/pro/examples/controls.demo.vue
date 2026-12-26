<script setup lang="ts">
import { ref } from 'vue'
import { Button, Input, Select, Switch, Drawer, Toast } from '@kit/ui'
const name = ref('')
const role = ref('编辑')
const enabled = ref(true)
const open = ref(false)
</script>
<template>
  <div class="demo-block">
    <Input v-model:value="name" placeholder="请输入姓名" allow-clear />
    <Select
      v-model:value="role"
      :options="['编辑', '访客'].map((value) => ({ value, label: value }))"
    />
    <div class="demo-buttons">
      <Switch v-model:checked="enabled" />允许提交
      <Button type="primary" :disabled="!enabled" @click="Toast.success('已保存演示数据')"
        >保存</Button
      >
      <Button @click="open = true">预览</Button>
    </div>
    <Drawer v-model:open="open" title="用户预览" width="70%">
      {{ name || '未命名' }} · {{ role }}
    </Drawer>
  </div>
</template>
