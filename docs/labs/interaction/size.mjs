// Independent Vite entries, NOT deltas for the production game.
import { build } from 'vite'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'

const query = "export {findPath,DEFAULT_QUERY_FILTER,FindPathResultFlags} from 'navcat'"
const snippets = {
  states: "export {assign,createActor,createMachine} from 'xstate'",
  query,
  generationAndQuery: query + ";export {generateSoloNavMesh} from 'navcat/blocks'",
}
const entry = fileURLToPath(new URL('./measure.mjs', import.meta.url))
export async function measure() {
  const sizes = {}
  for (const [name, code] of Object.entries(snippets)) {
    const { output } = await build({
      configFile: false,
      logLevel: 'error',
      plugins: [
        {
          name: 'study-entry',
          resolveId: (id) => (id === entry ? entry : null),
          load: (id) => (id === entry ? code : null),
        },
      ],
      build: {
        write: false,
        target: 'esnext',
        minify: true,
        rollupOptions: { input: entry, preserveEntrySignatures: 'strict' },
      },
    })
    const bytes = output
      .filter((c) => c.type === 'chunk')
      .reduce((n, c) => n + gzipSync(c.code).length, 0)
    sizes[name] = bytes
  }
  return sizes
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [name, n] of Object.entries(await measure())) console.log(name, n, 'bytes, gzip')
}
