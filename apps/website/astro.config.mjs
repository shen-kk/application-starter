import { defineConfig } from 'astro/config'
import vue from '@astrojs/vue'
import tailwind from '@tailwindcss/vite'
export default defineConfig({ base: process.env.KIVO_BASE || '/', integrations: [vue()], vite: { plugins: [tailwind()] } })
