import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  plugins: [vue(), tailwind()],
  clearScreen: false,
  build: { target: 'es2022' },
})
