import { unzipSync, zipSync, strFromU8, strToU8 } from './zip.js'
import { plan } from './plan.mjs'
self.onmessage = async ({ data }) => {
  try {
    const r = await fetch('./template.zip')
    if (!r.ok) throw Error('模板下载失败，请重试')
    const src = unzipSync(new Uint8Array(await r.arrayBuffer()))
    const output = {}
    plan(data.dir, data.name, data.apps, data, {
      read: (path) => JSON.parse(strFromU8(output[path] ?? src[path])),
      copy: (path) => {
        for (const file of Object.keys(src))
          if (file === path || file.startsWith(path + '/')) output[file] = src[file]
      },
      save: (path, text) => (output[path] = strToU8(text)),
    })
    const bytes = zipSync({ [data.dir]: output }, { level: 3 })
    self.postMessage({ bytes }, [bytes.buffer])
  } catch (e) {
    self.postMessage({ error: e.message })
  }
}
