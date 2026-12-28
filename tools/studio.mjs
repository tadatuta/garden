import { server } from './lib/server.mjs'
import { parseArgs } from 'node:util'
import { framing } from './lib/cameras.js'
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    port: { type: 'string' },
    draft: { type: 'boolean' },
    full: { type: 'boolean' },
    time: { type: 'string' },
    motion: { type: 'string' },
  },
})
const scene = positionals[0] ?? 'throne'
if (!Object.hasOwn(framing, scene) || positionals.length > 1)
  throw Error('Choose one of ' + Object.keys(framing).join(', '))
const port = Number(values.port ?? 5185)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid port')
const vite = await server(port)
const url = new URL('studio.html', vite.resolvedUrls.local[0])
url.searchParams.set('scene', scene)
for (const [k, v] of Object.entries(values)) if (k !== 'port') url.searchParams.set(k, v)
console.log(url.href)
