// Publish only from a single combined working tree. Write both caches
// after their respective validation passes, never from a parallel worker.
import { parseArgs } from 'node:util'
import { spawnSync } from 'node:child_process'
const { values } = parseArgs({
  options: {
    levels: { type: 'boolean' },
    profile: { type: 'boolean' },
    phone: { type: 'boolean' },
    contacts: { type: 'boolean' },
    browser: { type: 'boolean' },
    webkit: { type: 'boolean' },
  },
})
function run(command, ...args) {
  console.log(command, ...args)
  const result = spawnSync(command, args, { stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}
for (const script of ['events', 'check-test', 'bake-test', 'travel'])
  run(process.execPath, 'tools/' + script + '.mjs')
const common = values.profile ? ['--profile'] : []
const options = values.levels ? ['--fresh', '--update'] : []
run('npm', 'test', '--', ...common, ...options)
// Use the validated lite index for the same moving-crowd checks as Pages.
run(process.execPath, 'tools/motion.mjs')
run(process.execPath, 'tools/world.mjs', '--full', ...common, ...options)
if (values.phone) run(process.execPath, 'tools/world.mjs', '--phone', ...common)
if (values.contacts)
  for (const mode of ['posed', 'near', 'roam']) run(process.execPath, 'tools/contacts.mjs', mode)
run('npm', 'run', 'build')
if (values.browser) run('npm', 'run', 'test:browser')
if (values.webkit) run(process.execPath, 'tools/iphone.mjs')
