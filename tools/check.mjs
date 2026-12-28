import { parseArgs } from 'node:util'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { affected, changedFiles, dependencies, groups, plan } from './lib/check-plan.mjs'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    quick: { type: 'boolean' },
    full: { type: 'boolean' },
    changed: { type: 'boolean' },
    base: { type: 'string' },
    ci: { type: 'boolean' },
    plan: { type: 'boolean' },
    force: { type: 'boolean' },
    all: { type: 'boolean' },
    'no-render': { type: 'boolean' },
  },
})
if (values.full && values.quick) throw Error('Choose one of --quick, --full')
if (values.base && !values.changed) throw Error('Use --base with --changed')
if (Number(values.changed || false) + Number(values.all || false) + Number(positionals.length > 0) !== 1)
  throw Error('Choose scenes by name, --all or --changed')

const scenes = values.all
  ? Object.keys(groups)
  : values.changed
    ? affected(changedFiles(values.base))
    : positionals
const jobs = plan(scenes, values)
console.log('Scenes', scenes.join(', ') || '—')
const output = 'research/checks'
const cache = new Map()
function fingerprint(args) {
  const hash = createHash('sha256')
  hash.update(JSON.stringify([process.version, process.platform, process.arch, ...args]))
  const inputs = dependencies([args[0], 'tools/check.mjs', 'package.json', 'package-lock.json'])
  for (const path of inputs) {
    if (!cache.has(path))
      cache.set(
        path,
        existsSync(path) ? createHash('sha256').update(readFileSync(path)).digest('hex') : null
      )
    hash.update(JSON.stringify([path, cache.get(path)]))
  }
  return hash.digest('hex')
}

for (const { key, args } of jobs) {
  const label = 'node ' + args.join(' ')
  if (values.plan) {
    console.log(label)
    continue
  }
  mkdirSync(output, { recursive: true })
  // Only cache deterministic node checks; browser/audio resources and CI
  // must be checked against the actual environment.
  const reuse = !values.ci && args[0] !== 'tools/linen.mjs'
  const stamp = reuse && output + '/' + fingerprint(args) + '.ok'
  if (stamp && !values.force && existsSync(stamp)) {
    console.log('Cached', label)
    continue
  }
  if (stamp) rmSync(stamp, { force: true })
  const details = output + '/pose-' + process.pid + '.json'
  rmSync(details, { force: true })
  console.log(label)
  const start = performance.now()
  const result = spawnSync(process.execPath, args, {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    env: { ...process.env, CHECK_DIAGNOSTIC: details },
  })
  const seconds = ((performance.now() - start) / 1000).toFixed(2)
  process.stdout.write(result.stdout || '')
  process.stderr.write(result.stderr || '')
  if (result.status !== 0) {
    const pose = existsSync(details) ? JSON.parse(readFileSync(details, 'utf8')) : {}
    const render = ['tools/render.mjs', key, '--angles', '--time=' + (pose.time ?? 0)]
    if (pose.point?.every(Number.isFinite)) render.push('--point=' + pose.point.join(','))
    if (args.includes('--full')) render.push('--full')
    render.push('--draft')
    const log = output + '/' + key + '-failure.json'
    const report = {
      scene: key,
      command: label,
      seconds,
      error: String(result.error || result.stderr || result.signal),
      ...pose,
      render: 'node ' + render.join(' '),
    }
    writeFileSync(log, JSON.stringify(report, null, 2) + '\n')
    rmSync(details, { force: true })
    console.error('See', log, '\n' + report.render)
    if (!values.ci && !values['no-render']) {
      const capture = spawnSync(process.execPath, render, { stdio: 'inherit', timeout: 150000 })
      if (capture.status !== 0)
        console.error('Diagnostic render failed', capture.error || capture.signal || capture.status)
    }
    process.exitCode = 1
    break
  }
  if (stamp) writeFileSync(stamp, label + '\n')
  console.log(seconds + ' s')
}
