import { PanelsTopLeft, ListChecks, Files, Table2, Blocks } from '@lucide/vue'
import { brand } from '@kit/design'
const groups = [
  {
    key: 'demo-basic',
    title: '基础与反馈',
    icon: PanelsTopLeft,
    examples: {
      controls: '基础控件',
      modal: '弹窗',
      delete: '删除确认',
      utility: '复制与异步确认',
      theme: '主题预览',
    },
  },
  {
    key: 'demo-form',
    title: '表单与选择',
    icon: ListChecks,
    examples: {
      form: '表单校验',
      conditional: '字段联动',
      selection: '树与地区选择',
      organize: '穿梭与排序',
    },
  },
  {
    key: 'demo-media',
    title: '编辑与上传',
    icon: Files,
    examples: { editor: '富文本编辑器', upload: '文件上传', crop: '图片裁剪' },
  },
  {
    key: 'demo-data',
    title: '表格与数据',
    icon: Table2,
    examples: { table: '数据表格', search: '搜索筛选', excel: 'Excel 导入导出' },
  },
]
const enabled = brand.features
export const catalog = enabled.examples
  ? groups.map((group) => ({
      ...group,
      examples: Object.fromEntries(
        Object.entries(group.examples).filter(
          ([key]) =>
            !['editor', 'upload', 'excel'].includes(key) || enabled[key as keyof typeof enabled],
        ),
      ),
    }))
  : []
export const demoFor = (key: string) => catalog.find((item) => item.key === key)
export { Blocks }
