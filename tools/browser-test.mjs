// Each suite receives its own ephemeral production server. Avoid tests
// accidentally hitting another agent's checkout on a fixed port.
import { preview } from 'vite'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
const vite = await preview({
  configFile: false,
  preview: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
})
try {
  for (const file of ['test', 'gestures', 'interactive', 'mobile']) {
    const { stdout } = await promisify(execFile)(
      process.execPath,
      ['tools/' + file + '.mjs', vite.resolvedUrls.local[0]],
      { maxBuffer: 1024 * 1024 * 8 }
    )
    console.log(stdout)
  }
} finally {
  await vite.close()
}
