// Selection and cache tests use an isolated scratch repository and a
// deliberately failing dummy check. Never mutate the real project/outputs.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { affected, groups, plan, dependencies } from './lib/check-plan.mjs'
import { framing } from './lib/cameras.js'
const keys = Object.keys(groups)
assert.equal(keys.length, 23)
assert.deepEqual(new Set(keys), new Set(Object.keys(framing)))
assert.deepEqual(affected(['src/world/abyss/jelly.js']), ['throne'])
assert.deepEqual(
  affected(['src/world/train/seat.js', 'src/world/scenes/egg.js', 'src/world/views/egg.js']),
  ['circle', 'egg']
)
// The giant ears are built between workshops. Their ground and shell
// contacts belong to the northern fire views, including the fallen figures.
assert.deepEqual(affected(['src/world/lobe.js', 'src/world/pinna.js']), ['fire'])
assert(plan(['fire'], { full: true }).some(({ args }) => args[0] === 'tools/pinna.mjs'))
assert.deepEqual(affected(['README.md', 'docs/night-watch.md']), [])
assert.deepEqual(affected(['src/new-file.js']), keys)
assert(affected(['src/world/embers/ground.js']).length > 1)
assert(dependencies(['tools/passage.mjs']).has('src/world/abyss/jelly.js'))
// The renderer and the pose checks share the scene builder. Diagnostic
// file writers must stay on the Node side of that boundary.
for (const file of dependencies(['tools/studio/app.js'])) {
  if (file.startsWith('tools/'))
    assert.doesNotMatch(readFileSync(file, 'utf8'), /(?:from|import)\s*['"]node:/, file)
}
const jobs = plan(keys, { full: true, ci: true })
assert.equal(new Set(jobs.map((j) => j.args.join(' '))).size, jobs.length)
assert(!jobs.some((j) => j.args[0] === 'tools/linen.mjs'))
for (const key of keys) {
  assert(jobs.some((j) => j.key === key && j.args.includes('--full')))
  assert(jobs.some((j) => j.key === key && !j.args.includes('--full')))
}
assert.throws(() => plan(['unknown']))
const dir = mkdtempSync(join(tmpdir(), 'garden-check-'))
const write = (file, text) => writeFileSync(join(dir, file), text)
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
const run = (...args) =>
  spawnSync(process.execPath, [resolve('tools/check.mjs'), ...args], { cwd: dir, env, encoding: 'utf8' })
const git = (...args) => execFileSync('git', args, { cwd: dir, env })
try {
  mkdirSync(join(dir, 'tools'))
  write('tools/passage.mjs', "import './shared.mjs'\nconsole.log('ran job')")
  write('tools/shared.mjs', '')
  git('init', '--quiet')
  git('add', 'tools')
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-q', '-m', 'fixture')
  const changed = () => run('--changed', '--plan', '--base=HEAD').stdout
  assert.match(changed(), /Scenes —/)
  mkdirSync(join(dir, 'src/world/scenes'), { recursive: true })
  write('src/world/scenes/dice.js', '')
  assert.match(changed(), /Scenes dice\n/)
  git('add', 'src')
  write('src/world/scenes/egg.js', '')
  assert.match(changed(), /Scenes dice, egg\n/)
  assert.match(run('throne').stdout, /ran job/)
  assert.match(run('throne').stdout, /Cached/)
  assert.match(run('throne', '--force').stdout, /ran job/)
  assert.match(run('throne', '--ci').stdout, /ran job/)
  write('tools/shared.mjs', '// edit')
  assert.match(run('throne').stdout, /ran job/)
  write('tools/render.mjs', "console.log('captured',process.argv.slice(2).join(' '))")
  write(
    'tools/passage.mjs',
    `import {failPose} from '${new URL('./lib/contacts.mjs', import.meta.url).href}'
 failPose('Collision',4.25,['one','two'],{toArray:()=>[3,2,-1]})`
  )
  const bad = run('throne')
  assert.equal(bad.status, 1)
  assert.match(bad.stdout, /captured throne --angles --time=4.25 --point=3,2,-1/)
  const report = JSON.parse(readFileSync(join(dir, 'research/checks/throne-failure.json'), 'utf8'))
  assert.deepEqual(report.objects, ['one', 'two'])
  assert.deepEqual(report.point, [3, 2, -1])
  assert(!run('throne', '--ci').stdout.includes('captured'))
} finally {
  rmSync(dir, { recursive: true, force: true })
}
console.log('23 scene plans, transitive cache, forced rerun and failure replay OK')
