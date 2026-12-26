import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'

const read = (f) => readFileSync(f, 'utf8')
if (existsSync('micro-apps/manifest.json')) {
  const { execFileSync } = await import('node:child_process')
  execFileSync(process.execPath, ['scripts/micro.mjs', '--check'])
}
const views = 'apps/admin/src/views'
if (existsSync(views)) {
  const { checkViews } = await import('./views.mjs')
  checkViews(views)
}
const dir = 'apps/mobile'
if (existsSync(dir)) {
  const cfg = JSON.parse(read(dir + '/pages.json'))
  const manifest = JSON.parse(read(dir + '/manifest.json'))
  const brand = JSON.parse(read('project.config.json'))
  if (
    !manifest['uni-app-x'].vapor ||
    manifest.name !== brand.name ||
    !read(dir + '/brand.ts').includes(brand.primary)
  )
    throw Error('检查 Vapor 和品牌配置，运行 pnpm brand:sync')
  for (const page of cfg.pages)
    if (!existsSync(dir + '/' + page.path + '.uvue')) throw Error(page.path)
  for (const name of [
    'App.uvue',
    ...readdirSync(dir + '/components', { recursive: true })
      .filter((file) => file.endsWith('.uvue'))
      .map((file) => 'components/' + file),
    ...cfg.pages.map((p) => p.path + '.uvue'),
  ]) {
    const code = read(dir + '/' + name)
    const { descriptor, errors } = parse(code, { filename: name })
    if (errors.length) throw errors[0]
    compileScript(descriptor, { id: 'mobile' })
    if (descriptor.template) {
      const output = compileTemplate({
        id: 'mobile',
        filename: name,
        source: descriptor.template.content,
      })
      if (output.errors.length) throw output.errors[0]
    }
    for (const [, tag] of code.matchAll(/<(wd-[a-z-]+)/g)) {
      if (
        !name.startsWith('components/') ||
        !existsSync(dir + '/node_modules/@wot-ui/x/components/' + tag + '/' + tag + '.vue')
      )
        throw Error('检查移动组件 ' + tag)
    }
  }
}
console.log('已选应用的结构检查通过')
