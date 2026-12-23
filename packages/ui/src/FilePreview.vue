<script setup lang="ts">
import { ref, watch } from 'vue'
import Modal from './Modal.vue'
import { safeUrl, fileSize, type UploadedFile } from './upload'
const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ file?: UploadedFile }>()
const failed = ref(false)
watch(
  () => [open.value, props.file],
  () => (failed.value = false),
)
</script>
<template>
  <Modal v-model:open="open" :title="file?.name || '文件预览'" :footer="null" :width="760">
    <div class="kit-preview" v-if="open && file && safeUrl(file.url)">
      <p v-if="failed" role="alert">预览失败，请检查地址或下载文件。</p>
      <img
        v-else-if="file.type.startsWith('image/')"
        :src="file.url"
        :alt="file.name"
        @error="failed = true"
      />
      <video
        v-else-if="file.type.startsWith('video/')"
        :src="file.url"
        controls
        playsinline
        preload="metadata"
        @error="failed = true"
      />
      <audio
        v-else-if="file.type.startsWith('audio/')"
        :src="file.url"
        controls
        @error="failed = true"
      />
      <p v-else>此格式请下载后查看。</p>
      <footer>
        <span>{{ fileSize(file.size) }}</span
        ><a :href="file.url" :download="file.name" target="_blank" rel="noopener noreferrer"
          >下载文件</a
        >
      </footer>
    </div>
    <p v-else-if="open" role="alert">没有可预览的文件。</p>
  </Modal>
</template>
<style scoped>
.kit-preview :is(img, video, audio) {
  display: block;
  margin: auto;
  max-width: 100%;
  max-height: 62vh;
  border-radius: var(--radius);
}
footer {
  display: flex;
  justify-content: space-between;
  color: var(--muted);
  margin-top: 16px;
}
footer a {
  color: var(--primary);
}
footer a:hover {
  text-decoration: underline;
}
</style>
