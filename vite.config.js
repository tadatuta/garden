import { defineConfig } from 'vite'
export default defineConfig({
  build: {
    rollupOptions: {
      input: [
        'index.html',
        'atlas.html',
        'study.html',
        'world.html',
        'light.html',
        'models.html',
        'daylight.html',
      ],
    },
  },
})
