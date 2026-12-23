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
  function json(file, update) {
    const full = path.join(root, file)
    const obj = JSON.parse(readFileSync(full, 'utf8'))
    if (update) {
      update(obj)
      writeFileSync(full, JSON.stringify(obj, null, 2) + '\n')
    }
    return obj
  }
  const { name, primary, desktopTitle } = json('project.config.json')
  validateBrand({ name, primary })
  if (existsSync(path.join(root, 'apps/desktop')))
    json('apps/desktop/src-tauri/tauri.conf.json', (conf) => {
      conf.productName = name === '应用模板' ? '桌面应用' : name
      conf.app.windows[0].title = name === '应用模板' ? desktopTitle : name + ' · ' + desktopTitle
    })
  if (!existsSync(path.join(root, 'apps/mobile'))) return
  json('apps/mobile/manifest.json', (conf) => {
    conf.name = name
  })
  json('apps/mobile/pages.json', (conf) => {
    conf.pages[0].style.navigationBarTitleText = name === '应用模板' ? '系统设置' : name
  })
  writeFileSync(
    path.join(root, 'apps/mobile/brand.ts'),
    '// 由 pnpm brand:sync 生成\nexport const name = ' +
      JSON.stringify(name) +
      '\nexport const primary = ' +
      JSON.stringify(primary) +
      '\n',
  )
}
if (process.argv[1] === fileURLToPath(import.meta.url)) syncBrand(process.cwd())
