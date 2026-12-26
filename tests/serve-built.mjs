// Serve only static build outputs from the three sample clients, on loopback.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
const mime = {
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}
for (const [app, port] of [
  ['admin', 4183],
  ['website', 4184],
  ['desktop', 4186],
  ['docs', 4187],
]) {
  const dir = resolve('apps', app, app === 'docs' ? '.vitepress/dist' : 'dist')
  createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1')
      const name = decodeURIComponent(url.pathname).replace(/\/$/, '/index.html')
      const route =
        app === 'admin' && !extname(url.pathname) && req.headers.accept?.includes('text/html')
      const file = resolve(dir, route ? 'index.html' : '.' + name)
      if (!file.startsWith(dir + sep)) throw Error('invalid path')
      const body = await readFile(file)
      res
        .writeHead(200, { 'content-type': mime[extname(file)] || 'application/octet-stream' })
        .end(body)
    } catch {
      res.writeHead(404).end()
    }
  }).listen(port, '127.0.0.1')
}
