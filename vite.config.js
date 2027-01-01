import { defineConfig } from 'vite'
import { landscapePlugin } from './tools/lib/baked-vite.mjs'
export default defineConfig({
  plugins: [landscapePlugin()],
  server: { watch: { ignored: ['**/research/**', '**/builds/**'] } },
  optimizeDeps: { entries: ['index.html', 'atlas.html'] },
  build: {
    rollupOptions: {
      input: ['index.html', 'atlas.html'],
    },
  },
})
