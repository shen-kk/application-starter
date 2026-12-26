import ts from 'typescript'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// 标准列表只接受声明式数据。请求逻辑放在 api 中，视图由公共组件渲染。
export function checkView(entry, code) {
  const fail = (message) => {
    throw Error(entry + ' ' + message)
  }
  if (
    !/^[a-z][a-z0-9-]*\.ts$/.test(entry) ||
    entry.startsWith('demo-') ||
    ['overview.ts', 'login.ts', 'access.ts'].includes(entry)
  )
    fail('标准列表仅接收 .ts 配置，overview、login 和 access 为系统保留')
  const file = ts.createSourceFile(entry, code, ts.ScriptTarget.Latest, true)
  const names = new Set()
  let helper = false
  let page = false
  function verifyValue(value) {
    if (
      ts.isStringLiteralLike(value) ||
      ts.isNumericLiteral(value) ||
      [ts.SyntaxKind.TrueKeyword, ts.SyntaxKind.FalseKeyword, ts.SyntaxKind.NullKeyword].includes(
        value.kind,
      )
    )
      return
    if (ts.isIdentifier(value) && names.has(value.text)) return
    if (ts.isArrayLiteralExpression(value)) return value.elements.forEach(verifyValue)
    if (ts.isObjectLiteralExpression(value)) {
      for (const prop of value.properties) {
        if (ts.isShorthandPropertyAssignment(prop) && !prop.objectAssignmentInitializer) {
          verifyValue(prop.name)
        } else if (ts.isPropertyAssignment(prop) && !ts.isComputedPropertyName(prop.name)) {
          verifyValue(prop.initializer)
        } else fail('仅支持静态配置项，请将接口实现在 api 中导出')
      }
      return
    }
    fail('仅支持常量、数据源引用和静态配置，禁止在页面中拼装视图')
  }
  for (const node of file.statements) {
    if (ts.isImportDeclaration(node)) {
      const id = node.moduleSpecifier.text
      const clause = node.importClause
      if (
        !clause ||
        (id !== '@kit/pro' &&
          id !== '@kit/data' &&
          !/^\.\.\/api\/[\w-]+(?:\/[\w-]+)*(?:\.ts)?$/.test(id))
      )
        fail('请使用公共组件和数据源，禁止直接引入 UI 或样式')
      if (clause.name) names.add(clause.name.text)
      if (clause.namedBindings && ts.isNamedImports(clause.namedBindings)) {
        for (const item of clause.namedBindings.elements) {
          if (
            id === '@kit/pro' &&
            !item.propertyName &&
            item.name.text === 'defineListPage' &&
            !clause.isTypeOnly &&
            !item.isType
          )
            helper = true
          else names.add(item.name.text)
        }
      }
    } else if (ts.isVariableStatement(node) && node.declarationList.flags & ts.NodeFlags.Const) {
      for (const variable of node.declarationList.declarations) {
        if (!ts.isIdentifier(variable.name) || !variable.initializer) fail('请使用具名常量')
        verifyValue(variable.initializer)
        names.add(variable.name.text)
      }
    } else if (
      ts.isExportAssignment(node) &&
      !node.isExportEquals &&
      !page &&
      ts.isCallExpression(node.expression) &&
      node.expression.expression.getText(file) === 'defineListPage' &&
      node.expression.arguments.length === 1 &&
      ts.isObjectLiteralExpression(node.expression.arguments[0])
    ) {
      const body = node.expression.arguments[0]
      verifyValue(body)
      const key = body.properties.find((p) => p.name.text === 'key')?.initializer
      if (!key || !ts.isStringLiteralLike(key) || key.text + '.ts' !== entry)
        fail('请让 key 与文件名一致')
      page = true
    } else fail('请使用 defineListPage 声明页面，禁止在配置中执行其他逻辑')
  }
  if (!helper || !page) fail('请从 @kit/pro 引入 defineListPage 并默认导出页面配置')
}
export function checkViews(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.DS_Store' || entry.name === '.gitkeep') continue
    if (!entry.isFile()) throw Error('标准列表目录仅接受配置文件 ' + entry.name)
    checkView(entry.name, readFileSync(join(dir, entry.name), 'utf8'))
  }
}
