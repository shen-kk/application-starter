import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync, lstatSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { syncBrand, validateBrand } from './brand.mjs'

const source = fileURLToPath(new URL('../', import.meta.url))
const apps = ['admin', 'website', 'desktop', 'mobile', 'mock', 'docs']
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

export function createProject(destination, name, requested = apps) {
  if (!destination) throw Error('用法：pnpm create:project ../demo 新项目 admin,website,docs')
  const out = resolve(destination)
  if (existsSync(out)) throw Error('目标已存在，请使用新目录')
  if (out.startsWith(source)) throw Error('请在模板目录外创建新项目')
  const selected = new Set(requested)
  if (!selected.size || [...selected].some((app) => !apps.includes(app)))
    throw Error('可选模块：' + apps.join(', '))
  const brand = { ...read('project.config.json'), name: name || basename(out), apps: [...selected] }
  validateBrand(brand)
  const folders = new Set()
  function visit(dir) {
    if (folders.has(dir)) return
    folders.add(dir)
    const manifest = read(dir + '/package.json')
    for (const dep of Object.keys(manifest.dependencies ?? {})) {
      if (dep.startsWith('@kit/')) visit('packages/' + dep.slice(5))
    }
  }
  for (const app of selected) visit('apps/' + app)
  const pkg = read('package.json')
  const slug =
    basename(out)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'my-app'
  pkg.name = slug
  const scripts = pkg.scripts
  delete scripts['create:project']
  delete scripts.test
  delete scripts['test:production']
  for (const key of Object.keys(scripts)) {
    const target = key.split(':')[1]?.replace('-web', '')
    if (apps.includes(target) && !selected.has(target)) delete scripts[key]
  }
  if (!selected.has('admin')) delete scripts['generate:page']
  if (!selected.has('desktop') && !selected.has('mobile')) delete scripts['micro:sync']
  const first = apps.find((k) => selected.has(k) && k !== 'mobile')
  if (!first) delete scripts['dev:all']
  scripts.dev = first
    ? 'pnpm dev:' + first + (first === 'desktop' ? '-web' : '')
    : 'node scripts/check.mjs'
  delete pkg.devDependencies['@playwright/test']
  scripts.check = 'pnpm typecheck && node scripts/check.mjs'
  const write = (file, value) =>
    writeFileSync(join(out, file), JSON.stringify(value, null, 2) + '\n')
  mkdirSync(out, { recursive: true })
  for (const file of [
    ...folders,
    '.gitignore',
    'pnpm-workspace.yaml',
    'tsconfig.json',
    'turbo.json',
    'AGENTS.md',
    '.prettierrc.json',
    '.prettierignore',
    'scripts/check.mjs',
    ...(scripts['micro:sync'] ? ['scripts/micro.mjs', 'micro-apps'] : []),
    'scripts/brand.mjs',
    'scripts/types.d.ts',
    ...(selected.has('admin') ? ['scripts/generate.mjs', 'scripts/views.mjs'] : []),
  ]) {
    cpSync(join(source, file), join(out, file), { recursive: true, filter })
  }
  write('package.json', pkg)
  write('project.config.json', brand)
  if (selected.has('desktop')) {
    const file = 'apps/desktop/src-tauri/tauri.conf.json'
    const config = read(file)
    config.identifier = 'dev.example.' + slug
    write(file, config)
  }
  if (selected.has('mobile')) {
    const manifest = read('apps/mobile/manifest.json')
    manifest.appid = ''
    manifest['mp-weixin'].appid = ''
    write('apps/mobile/manifest.json', manifest)
  }
  syncBrand(out)
  writeFileSync(
    join(out, 'README.md'),
    '# ' +
      brand.name +
      '\n\n包含 ' +
      [...selected].join('、') +
      '。使用 Node 24.14+ 和 pnpm 11。运行 pnpm install 后，使用 pnpm check 检查工程。\n\n' +
      Object.keys(scripts)
        .filter((k) => k.startsWith('dev:'))
        .map((k) => '- `pnpm ' + k + '`')
        .join('\n') +
      '\n\n' +
      (selected.has('mobile') ? '移动端用 HBuilderX 5.31+ 打开 apps/mobile。\n' : '') +
      '发布前配置应用标识与服务地址。更换品牌请修改 project.config.json 并执行 pnpm brand:sync。\n',
  )
  return out
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , dest, name, list] = process.argv
  console.log('已创建 ' + createProject(dest, name, list?.split(',')))
}
