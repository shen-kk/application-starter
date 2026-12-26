<script setup lang="ts">
import { ref } from 'vue'
import { FileUpload, mediaTypes, type UploadedFile } from '@kit/ui'
import { useDemoUpload } from './useDemoUpload'
const { upload, remote } = useDemoUpload()
const files = ref<UploadedFile[]>([])
const busy = ref(false)
</script>
<template>
  <section class="demo-block">
    <label><input type="checkbox" v-model="remote" :disabled="busy" />上传到本机 Mock</label>
    <FileUpload
      v-model="files"
      :upload="upload"
      :accept="mediaTypes + ',application/pdf,text/plain'"
      :max-count="5"
      @busy="busy = $event"
    />
    <output
      >已添加 {{ files.length }} 个文件 ·
      {{ remote ? '上传至本机 3001 端口' : '仅本页预览，刷新后失效' }}</output
    >
  </section>
</template>
