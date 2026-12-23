export type SheetColumn = { key: string; label: string; required?: boolean }
export type SheetRow = Record<string, string>
async function book() {
  const { default: Excel } = await import('exceljs')
  return new Excel.Workbook()
}
function validate(columns: SheetColumn[]) {
  if (
    !columns.length ||
    columns.length > 100 ||
    columns.some((c) => !c.key || !c.label.trim()) ||
    new Set(columns.map((c) => c.key)).size !== columns.length ||
    new Set(columns.map((c) => c.label.trim())).size !== columns.length
  )
    throw Error('请提供 1 至 100 个名称和键均不重复的列')
}
export async function exportXlsx(columns: SheetColumn[], rows: SheetRow[], name = '数据') {
  validate(columns)
  const wb = await book()
  const sheet = wb.addWorksheet('数据', { views: [{ state: 'frozen', ySplit: 1 }] })
  sheet.columns = columns.map((c) => ({
    header: c.label.trim(),
    width: Math.max(20, c.label.length * 2 + 4),
  }))
  for (const row of rows) sheet.addRow(columns.map((c) => String(row[c.key] ?? '')))
  const header = sheet.getRow(1)
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF315FDC' } }
  header.height = 24
  const url = URL.createObjectURL(
    new Blob([await wb.xlsx.writeBuffer()], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = name + '.xlsx'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export async function importXlsx(
  file: File,
  columns: SheetColumn[],
  limit = 5000,
): Promise<SheetRow[]> {
  validate(columns)
  if (!/\.xlsx$/i.test(file.name) || !file.size || file.size > 5 * 1024 * 1024)
    throw Error('请使用 5 MB 以内的 XLSX 文件')
  const wb = await book()
  try {
    await wb.xlsx.load(await file.arrayBuffer())
  } catch {
    throw Error('文件无法解析，请检查格式或重新下载模板')
  }
  const sheet = wb.worksheets[0]
  if (!sheet || sheet.rowCount < 2) throw Error('首张工作表没有数据')
  if (sheet.rowCount > limit + 1 || sheet.columnCount > 100) throw Error('工作表超出行数或列数限制')
  const positions = new Map<string, number>()
  sheet.getRow(1).eachCell((cell, i) => {
    const title = cell.text.trim()
    if (!title) return
    if (positions.has(title)) throw Error('表头重复：' + title)
    positions.set(title, i)
  })
  for (const c of columns) if (!positions.has(c.label.trim())) throw Error('缺少列 ' + c.label)
  const results: SheetRow[] = []
  sheet.eachRow((row, n) => {
    if (n === 1) return
    const values = columns.map((c) => {
      const cell = row.getCell(positions.get(c.label.trim())!)
      if (
        cell.formula ||
        (typeof cell.value === 'object' && cell.value && 'sharedFormula' in cell.value)
      )
        throw Error('第 ' + n + ' 行含公式，请粘贴为值')
      return cell.text.trim()
    })
    if (!values.some(Boolean)) return
    const missing = columns.find((c, i) => c.required && !values[i])
    if (missing) throw Error('第 ' + n + ' 行缺少' + missing.label)
    results.push(Object.fromEntries(columns.map((c, i) => [c.key, values[i]])))
  })
  if (!results.length) throw Error('没有有效数据')
  return results
}
