import { createServer } from 'vite'
export async function server(port = 0) {
  const vite = await createServer({
    configFile: false,
    cacheDir: 'node_modules/.vite-studio-' + port,
    server: {
      host: '127.0.0.1',
      port,
      strictPort: true,
      hmr: !!port,
      // Archived releases and generated captures can outnumber the OS
      // watcher budget. Batch renders do not need live file updates.
      watch: port ? { ignored: ['**/builds/**', '**/research/**'] } : null,
    },
    optimizeDeps: { entries: ['studio.html'] },
    logLevel: 'error',
  })
  await vite.listen()
  return vite
}
