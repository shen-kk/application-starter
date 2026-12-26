import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync, lstatSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { apps, plan } from './plan.mjs'

const source = fileURLToPath(new URL('../', import.meta.url))

const read = (name) => JSON.parse(readFileSync(join(source, name), 'utf8'))
const excluded = new Set([
  'node_modules',
  'target',
  'gen',
  'dist',
  '.astro',
  '.turbo',
  '.output',
  '.nitro',
  'unpackage',
  '.DS_Store',
  'cache',
  '.git',
  '.idea',
  '.hbuilderx',
  'test-results',
  'test-fixtures',
])
const filter = (path) =>
  !excluded.has(basename(path)) &&
  !basename(path).startsWith('.env') &&
  !/\.(pem|key|p12|keystore|jks|mobileprovision)$/.test(path) &&
  !lstatSync(path).isSymbolicLink()

export function createProject(destination, name, requested = apps, options = {}) {
  if (!destination) throw Error('用法：pnpm create:project ../demo 新项目 admin,website,docs')
  const out = resolve(destination)
  if (existsSync(out)) throw Error('目标已存在，请使用新目录')
  if (out.startsWith(source)) throw Error('请在模板目录外创建新项目')
  const writes = new Map()
  const files = []
  plan(basename(out), name, requested, options, {
    read: (file) => (writes.has(file) ? JSON.parse(writes.get(file)) : read(file)),
    save: (file, value) => writes.set(file, value),
    copy: (file) => files.push(file),
  })
  mkdirSync(out, { recursive: true })
  for (const file of files)
    cpSync(
      join(
        source,
        file === '.gitignore' && !existsSync(join(source, file)) ? 'gitignore.txt' : file,
      ),
      join(out, file),
      { recursive: true, filter },
    )
  for (const [file, value] of writes) writeFileSync(join(out, file), value)
  return out
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , dest, name, list] = process.argv
  console.log('已创建 ' + createProject(dest, name, list?.split(',')))
}
