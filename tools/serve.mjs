import { views } from '../src/world/map.js'
import { createServer } from 'node:http'
import { statSync, createReadStream } from 'node:fs'
import { extname, resolve, sep } from 'node:path'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
}
createServer((req, res) => {
  try {
    const url = new URL(req.url, 'http://preview')
    const path = decodeURIComponent(url.pathname)
    const start = url.searchParams.get('start')
    if (start !== null && !Object.hasOwn(views, start)) throw Error()
    const prefix = path.match(/^\/(v\d+)(?:\/|$)/)?.[1]
    const root = resolve('builds', prefix || 'latest')
    const file = resolve(
      root,
      '.' + (prefix ? path.slice(prefix.length + 1) : path) + (path.endsWith('/') ? 'index.html' : '')
    )
    if (!file.startsWith(root + sep) || !statSync(file).isFile()) throw Error()
    res.writeHead(200, {
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'Cache-Control': file.endsWith('.html') ? 'no-cache' : 'public,max-age=3600',
    })
    createReadStream(file).pipe(res)
  } catch {
    res.writeHead(404).end()
  }
}).listen(3000, '0.0.0.0')
