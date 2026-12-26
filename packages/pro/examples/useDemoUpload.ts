import { ref, onBeforeUnmount } from 'vue'
import { httpUpload, type UploadHandler } from '@kit/ui'
export function useDemoUpload() {
  const remote = ref(false)
  const urls = new Set<string>()
  const endpoint =
    'http://' + (location.hostname === '127.0.0.1' ? '127.0.0.1' : 'localhost') + ':3001/api/files'
  const send = httpUpload(endpoint)
  const upload: UploadHandler = async (file, ctx) => {
    if (remote.value) return send(file, ctx)
    const url = URL.createObjectURL(file)
    urls.add(url)
    return url
  }
  onBeforeUnmount(() => urls.forEach((url) => URL.revokeObjectURL(url)))
  return { upload, remote }
}
