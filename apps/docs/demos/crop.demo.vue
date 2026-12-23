<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue'
import { ImageCrop } from '@kit/ui'
const url = ref('')
function finish(file: File) {
  URL.revokeObjectURL(url.value)
  url.value = URL.createObjectURL(file)
}
onBeforeUnmount(() => URL.revokeObjectURL(url.value))
</script>
<template>
  <div class="demo-block">
    <ImageCrop :size="512" @crop="finish" /><a v-if="url" :href="url" download="crop.png"
      >下载裁剪结果</a
    >
  </div>
</template>
