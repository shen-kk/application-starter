import { execFileSync } from 'node:child_process'
import { mkdirSync, cpSync, copyFileSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { zipSync, strToU8 } from 'fflate'
import './pack.mjs'
const base = '/Kivo/'
const env = {
  ...process.env,
  KIVO_BASE: base,
  KIVO_DOCS_BASE: base + 'docs/',
  PUBLIC_ADMIN_URL: base + 'admin/overview/?preview=1',
  PUBLIC_DOCS_URL: base + 'docs/',
  PUBLIC_BUILDER_URL: base + 'create/',
  VITE_DOCS_URL: base + 'docs/',
  VITE_KIVO_PREVIEW: 'true',
}
function build(name, ...extra) {
  execFileSync('pnpm', ['--filter', '@kit/' + name, 'exec', ...extra], {
    env,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })
}
build('admin', 'vite', 'build', '--base', base + 'admin/')
build('website', 'astro', 'build')
build('docs', 'vitepress', 'build')
const dir = 'release/site'
rmSync(dir, { recursive: true, force: true })
const copy = (a, b) => cpSync(a, dir + '/' + b, { recursive: true })
copy('apps/website/dist', '')
copy('apps/admin/dist', 'admin')
copy('apps/docs/.vitepress/dist', 'docs')
copy('scripts/site', 'create')
copy('scripts/plan.mjs', 'create/plan.mjs')
copy('node_modules/fflate/esm/browser.js', 'create/zip.js')
copy('node_modules/fflate/LICENSE', 'create/LICENSE-fflate.txt')
copy('release/toolkit', 'create')
for (const route of [
  'login',
  'overview',
  'access',
  'demo-basic',
  'demo-form',
  'demo-media',
  'demo-data',
]) {
  mkdirSync(dir + '/admin/' + route, { recursive: true })
  copyFileSync(dir + '/admin/index.html', dir + '/admin/' + route + '/index.html')
}
const css = readFileSync('packages/design/src/theme.css', 'utf8')
const tokens = Object.fromEntries(
  [...css.split('}')[0].matchAll(/--([\w-]+):\s*(#[\da-f]{6}|\d+px);/gi)].map(([, key, v]) => [
    key,
    v.startsWith('#') ? { $type: 'color', $value: v } : { $type: 'dimension', $value: v },
  ]),
)
writeFileSync(dir + '/create/tokens.json', JSON.stringify(tokens, null, 2))
writeFileSync(
  dir + '/create/design.zip',
  zipSync({
    'tokens.json': strToU8(JSON.stringify(tokens, null, 2)),
    'logo.svg': readFileSync('packages/design/src/elephant.svg'),
    'components.svg': readFileSync('docs/components.svg'),
    'theme.css': strToU8(css),
    'README.md': readFileSync('docs/figma.md'),
  }),
)
writeFileSync(dir + '/.nojekyll', '')
