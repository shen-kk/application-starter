import type { ToolbarPlugin } from '@kit/pro'
export const exportPage: ToolbarPlugin['run'] = async ({
  schema,
  items,
  page,
  selected,
  columns,
}) => {
  const fields = columns ?? schema.fields
  const csv = [fields.map((f) => f.label), ...items.map((r) => fields.map((f) => r[f.key]))]
    .map((line) =>
      line
        .map(
          (val) =>
            '"' +
            String(val ?? '')
              .replace(/^\s*[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(','),
    )
    .join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }))
  link.download =
    schema.title + (selected ? '-选中' + items.length + '条' : '-第' + page + '页') + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
