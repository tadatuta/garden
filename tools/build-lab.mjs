// One self-contained file for Pages, sharing and offline review. Keep the
// game build graph unchanged, including its loading and memory budget.
import { build } from 'vite'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { measure } from '../docs/labs/interaction/size.mjs'
const path = 'docs/labs/interaction/'
const sizes = await measure()
const bundle = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  define: { __LAB_SIZES__: JSON.stringify(sizes) },
  build: {
    target: 'esnext',
    write: false,
    lib: { entry: path + 'page.js', formats: ['es'] },
    minify: true,
  },
})
const [{ output }] = Array.isArray(bundle) ? bundle : [bundle]
if (output.length !== 1) throw Error('Lab should fit in one portable document')
let html = await readFile(path + 'page.html', 'utf8')
for (const [key, file] of [
  ['face', 'cormorant-garamond'],
  ['text', 'manrope'],
]) {
  for (const family of ['latin', 'cyrillic']) {
    const f = await readFile(
      'node_modules/@fontsource/' + file + '/files/' + file + '-' + family + '-500-normal.woff2'
    )
    html = html.replace('@' + key + '-' + family + '@', () => f.toString('base64'))
  }
}
html = html.replace('/* lab */', () => output[0].code.replace(/<\/script/gi, '<\\/script'))
await mkdir('dist', { recursive: true })
await writeFile('dist/experiments.html', html)
console.log('experiments.html', Math.round(Buffer.byteLength(html) / 1024), 'KiB')
