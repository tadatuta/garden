import { defineConfig } from 'vite'
import { cp, rename } from 'node:fs/promises'
import { join } from 'node:path'
import { landscapePlugin } from './tools/lib/baked-vite.mjs'

// The standalone game only ships runtime textures, sound and rig data.
const gameFiles = {
  name: 'game-files',
  async writeBundle({ dir }) {
    const files = [
      'world',
      'nature',
      'licenses',
      'genesis/soma.bin',
      'genesis/NOTICE.txt',
      'icon.svg',
      'brushwork.webp',
      'plumage.webp',
    ]
    await Promise.all(files.map((path) => cp(join('public', path), join(dir, path), { recursive: true })))
    await rename(join(dir, 'world.html'), join(dir, 'index.html'))
  },
}
export default defineConfig(({ mode }) => {
  const game = mode === 'world'
  const input = game ? ['world.html'] : ['index.html', 'atlas.html', 'world.html']
  return {
    plugins: [landscapePlugin(), game && gameFiles],
    server: { watch: { ignored: ['**/research/**', '**/builds/**'] } },
    optimizeDeps: { entries: input },
    build: {
      outDir: game ? 'builds/world' : 'dist',
      copyPublicDir: !game,
      rollupOptions: { input },
    },
  }
})
