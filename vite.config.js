import { defineConfig } from 'vite'
export default defineConfig({
  build: {
    rollupOptions: {
      input: [
        'index.html',
        'atlas.html',
        'world.html',
        'light.html',
        'models.html',
        'daylight.html',
        'throne.html',
      ],
    },
  },
})
