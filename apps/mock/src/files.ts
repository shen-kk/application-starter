import { randomUUID } from 'node:crypto'
import {
  createError,
  getHeader,
  readMultipartFormData,
  setHeader,
  setResponseStatus,
  type H3Event,
} from 'h3'
const storage = new Map<string, { data: Buffer; type: string }>()
const limit = 20 * 1024 * 1024
let bytes = 0
const allowed = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'application/pdf',
  'text/plain',
])
export async function files(event: H3Event, id?: string) {
  if (event.method === 'POST' && !id) {
    const size = Number(getHeader(event, 'content-length'))
    if (!Number.isSafeInteger(size) || size < 1 || size > limit + 65536)
      throw createError({ statusCode: 413 })
    const parts = await readMultipartFormData(event)
    const file = parts?.[0]
    if (!file || parts?.length !== 1 || file.name !== 'file' || !file.filename || !file.data.length)
      throw createError({ statusCode: 400 })
    if (!file.type || !allowed.has(file.type)) throw createError({ statusCode: 415 })
    if (file.data.length > limit) throw createError({ statusCode: 413 })
    while (bytes + file.data.length > limit * 3 || storage.size >= 100) {
      const first = storage.keys().next().value!
      bytes -= storage.get(first)!.data.length
      storage.delete(first)
    }
    const key = randomUUID()
    storage.set(key, { type: file.type, data: Buffer.from(file.data) })
    bytes += file.data.length
    return { url: '/api/files/' + key }
  }
  const item = id && storage.get(id)
  if (!item || event.method !== 'GET') throw createError({ statusCode: 404 })
  setHeader(event, 'Content-Type', item.type)
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  setHeader(
    event,
    'Content-Disposition',
    /^(image|video)\//.test(item.type) ? 'inline' : 'attachment',
  )
  setHeader(event, 'Cache-Control', 'no-store')
  setHeader(event, 'Content-Security-Policy', "default-src 'none'; sandbox")
  const range = getHeader(event, 'range')
  if (range && item.type.startsWith('video/')) {
    const match = /^bytes=(\d+)-(\d*)$/.exec(range)
    const start = Number(match?.[1]),
      end = Math.min(Number(match?.[2] || item.data.length - 1), item.data.length - 1)
    if (!match || start > end) throw createError({ statusCode: 416 })
    setResponseStatus(event, 206)
    setHeader(event, 'Content-Range', 'bytes ' + start + '-' + end + '/' + item.data.length)
    return item.data.subarray(start, end + 1)
  }
  return item.data
}
