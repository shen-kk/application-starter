import { Download } from '@lucide/vue'
import { brand } from '@kit/design'
import type { ToolbarPlugin } from '@kit/pro'

export const plugins: ToolbarPlugin[] = []
if (brand.plugins.exportCsv)
  plugins.push({
    id: 'csv',
    label: '导出当前页',
    selectionLabel: '导出选中',
    permission: 'export',
    icon: Download,
    async run(ctx) {
      const { exportPage } = await import('./csv')
      await exportPage(ctx)
    },
  })
