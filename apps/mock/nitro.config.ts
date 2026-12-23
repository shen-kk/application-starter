import { defineNitroConfig } from 'nitropack/config'
export default defineNitroConfig({
  compatibilityDate: '2026-12-19',
  preset: 'node-server',
  externals: { inline: ['@kit/data'] },
})
