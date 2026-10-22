import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  // Relative base so the build works when hosted in a subpath/iframe (Poki).
  base: './',
})
