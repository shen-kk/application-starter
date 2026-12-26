import { applyBrand } from './plan.mjs'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
export function validateBrand({ name, primary }) {
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    /[\\/:*?"<>|]/.test(name) ||
    !/^#[0-9a-f]{6}$/i.test(primary)
  )
    throw Error('请检查产品名和六位主色')
}
export function syncBrand(root) {
  const read = (file) => JSON.parse(readFileSync(path.join(root, file), 'utf8'))
  const brand = read('project.config.json')
  validateBrand(brand)
  brand.apps = brand.apps.filter((app) => existsSync(path.join(root, 'apps', app)))
  applyBrand(read, (file, value) => writeFileSync(path.join(root, file), value), brand)
}
if (process.argv[1] === fileURLToPath(import.meta.url)) syncBrand(process.cwd())
