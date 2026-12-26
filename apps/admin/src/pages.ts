import type { ListSchema } from '@kit/pro'

const configs = import.meta.glob<ListSchema>('./views/*.ts', { eager: true, import: 'default' })
export const pages = Object.values(configs)

// Only the isolated Playwright server loads the list regression fixtures.
if (import.meta.env.MODE === 'list-tests') {
  const fixtures = import.meta.glob<ListSchema>('../test-fixtures/*.ts', { import: 'default' })
  pages.push(...(await Promise.all(Object.values(fixtures).map((load) => load()))))
}
