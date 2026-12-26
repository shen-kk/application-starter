<script setup lang="ts">
import { ref } from 'vue'
import { AppProvider, Button, Switch, Input } from '@kit/ui'
const dark = ref(false)
const radius = ref(12)
</script>
<template>
  <AppProvider local :dark="dark" primary="#7354d7" :radius="radius">
    <div class="demo-block">
      <div class="demo-buttons">
        <Switch v-model:checked="dark" />深色模式
        <Button type="primary" @click="radius = radius ? 0 : 12">切换圆角</Button>
      </div>
      <Input placeholder="输入内容查看焦点色" />
    </div>
  </AppProvider>
</template>
