import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { available, cachePath, sectionBytes } from './baked.mjs'

// Only expose sections that match the local sources. The Vite server
// computes this list again on reload, even if a builder changed mid-session.
export function landscapePlugin() {
  const folder = 'world/geometry/'
  const publish = process.env.GARDEN_BAKED === '1'
  return {
    name: 'garden-landscape',
    config(_, env) {
      return { define: { __GARDEN_BAKED__: JSON.stringify(publish || env.command === 'serve') } }
    },
    configureServer(server) {
      server.middlewares.use('/' + folder, async (req, res, next) => {
        try {
          const file = req.url.slice(1)
          if (['lite.json', 'full.json'].includes(file)) {
            res.setHeader('Content-Type', 'application/json')
            res.setHeader('Cache-Control', 'no-store')
            return res.end(JSON.stringify(await available(file === 'lite.json')))
          }
          if (!/^[0-9a-f]{64}\.bin$/.test(file)) return next()
          const data = await readFile(join(cachePath, file))
          res.setHeader('Content-Type', 'application/octet-stream')
          res.end(data)
        } catch {
          res.statusCode = 404
          res.end()
        }
      })
    },
    async generateBundle() {
      if (!publish) return
      const emitted = new Set()
      for (const cpu of [true, false]) {
        const entries = await available(cpu)
        const profile = cpu ? 'lite' : 'full'
        if (!Object.keys(entries).length) continue
        for (const [key, { sha }] of Object.entries(entries)) {
          if (emitted.has(sha)) continue
          try {
            const data = await sectionBytes(sha)
            this.emitFile({ type: 'asset', fileName: folder + sha + '.bin', source: data })
            emitted.add(sha)
          } catch {
            delete entries[key]
          }
        }
        this.emitFile({
          type: 'asset',
          fileName: folder + profile + '.json',
          source: JSON.stringify(entries),
        })
      }
    },
  }
}
