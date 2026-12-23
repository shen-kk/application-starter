export interface UploadedFile {
  name: string
  url: string
  type: string
  size: number
}
export type UploadHandler = (
  file: File,
  context: { signal: AbortSignal; progress: (percent: number) => void },
) => Promise<string>
export const mediaTypes = 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm'
export function safeUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) return false
  try {
    return ['blob:', 'https:', 'http:'].includes(new URL(value, document.baseURI).protocol)
  } catch {
    return false
  }
}
export function accepts(file: File, accept: string) {
  return accept.split(',').some((value) => {
    const rule = value.trim().toLowerCase()
    if (!rule || rule === '*/*') return true
    if (rule.startsWith('.')) return file.name.toLowerCase().endsWith(rule)
    return rule.endsWith('/*') ? file.type.startsWith(rule.slice(0, -1)) : file.type === rule
  })
}
export function fileSize(bytes: number) {
  return bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.ceil(bytes / 1024) + ' KB'
}
export function httpUpload(
  endpoint: string,
  options: { headers?: Record<string, string>; field?: string; timeout?: number } = {},
): UploadHandler {
  return (file, { signal, progress }) =>
    new Promise((resolve, reject) => {
      const request = new XMLHttpRequest()
      const cancel = () => request.abort()
      if (signal.aborted) return reject(new Error('上传已取消'))
      request.open('POST', endpoint)
      request.responseType = 'json'
      request.timeout = options.timeout ?? 120000
      for (const [key, value] of Object.entries(options.headers ?? {}))
        request.setRequestHeader(key, value)
      request.upload.onprogress = (e) => {
        if (e.lengthComputable) progress(Math.round((e.loaded / e.total) * 100))
      }
      request.onload = () => {
        const url = request.response?.url
        if (request.status < 200 || request.status >= 300)
          return reject(new Error('上传失败（' + request.status + '）'))
        if (!safeUrl(url)) return reject(new Error('上传接口未返回有效地址'))
        resolve(new URL(url, request.responseURL || endpoint).href)
      }
      request.ontimeout = () => reject(new Error('上传超时，请重试'))
      request.onerror = () => reject(new Error('网络连接失败，请重试'))
      request.onabort = () => reject(new Error('上传已取消'))
      request.onloadend = () => signal.removeEventListener('abort', cancel)
      const body = new FormData()
      body.append(options.field ?? 'file', file)
      signal.addEventListener('abort', cancel, { once: true })
      request.send(body)
    })
}
