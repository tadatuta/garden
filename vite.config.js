import { defineConfig } from 'vite'
import { landscapePlugin } from './tools/lib/baked-vite.mjs'
export default defineConfig({
  plugins: [landscapePlugin()],
  build: {
    rollupOptions: {
      input: [
        'index.html',
        'atlas.html',
        'world.html',
        'light.html',
        'models.html',
        'portrait.html',
        'daylight.html',
        'throne.html',
      ],
    },
  },
})
