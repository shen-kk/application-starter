import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
export function generate(key, entity, root = process.cwd()) {
  if (
    !/^[a-z][a-z0-9-]*$/.test(key || '') ||
    ['overview', 'login', 'access', 'users', 'orders'].includes(key) ||
    key.startsWith("demo-") ||
    !entity?.trim()
  )
    throw Error('用法：pnpm generate:page products 商品（英文标识须唯一）')
  const source = `import {defineListPage} from '@kit/pro'
const statuses = ['已启用','待审核','已停用']
export default defineListPage({
 key: ${JSON.stringify(key)}, title: ${JSON.stringify(entity + '管理')}, entity: ${JSON.stringify(entity)}, statuses,
 fields: [
   {key:'name',label:${JSON.stringify(entity + '名称')},type:'name',min:180},
   {key:'status',label:'状态',type:'status'},
   {key:'date',label:'创建时间',type:'date',min:165}
 ]
})
`
  writeFileSync(path.join(root, 'apps/admin/src/views', key + '.ts'), source, { flag: 'wx' })
}
if (process.argv[1] === fileURLToPath(import.meta.url)) generate(...process.argv.slice(2, 4))
