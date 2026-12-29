// Compare the endpoints predicted by adjacent bones on the same model.
// The skin is continuous even when these predictions differ. Large
// differences identify a joint to inspect, not a hole in the surface.
import { Vector3 } from 'three'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { triptych } from '../src/world/index.js'
import { readLevels } from '../src/world/reductions.js'

const full = process.argv.includes('--full')
const detail = full ? 'full' : 'lite'
const levels = readLevels(gunzipSync(await readFile('public/world/' + detail + '.idx')))
const world = triptych({ render() {}, setRenderTarget() {} }, !full, undefined, levels)
const times = [0, 0.35, 1.2, 2.6, 4.1, 6.7, 9.2, 13.8, 19, 25.45, 32]
const eye = new Vector3(2, 1.6, 1)
const records = new Map()
for (const actor of world.cast) {
  if (!actor.body?.arms?.length && !actor.body?.legs?.length) continue
  const { key, pose, o, u, v } = actor
  records.set(actor, { key, name: o.name, pose, u, v, joints: {} })
}

const start = new Vector3()
const end = new Vector3()
function measure(actor, time, target, point, a, b) {
  start.fromArray(point).applyMatrix4(actor.b[a])
  end.fromArray(point).applyMatrix4(actor.b[b])
  const mm = 1000 * start.distanceTo(end)
  if (!Number.isFinite(mm)) throw Error(actor.key + ' ' + target + ' at ' + time)
  const { joints } = records.get(actor)
  if (!joints[target] || mm > joints[target].mm) joints[target] = { mm, time }
}

for (const time of times) {
  for (const animate of world.animate) animate(time)
  world.perform(time, eye)
  for (const actor of records.keys()) {
    for (const { id, shoulder, elbow, wrist } of actor.body.arms ?? []) {
      measure(actor, time, 'shoulder' + id, shoulder, 2, id)
      measure(actor, time, 'elbow' + id, elbow, id, id + 1)
      measure(actor, time, 'wrist' + id, wrist, id + 1, id + 2)
    }
    for (const { thigh, hip, knee, ankle } of actor.body.legs ?? []) {
      measure(actor, time, 'hip' + thigh, hip, 1, thigh)
      measure(actor, time, 'knee' + thigh, knee, thigh, thigh + 1)
      measure(actor, time, 'ankle' + thigh, ankle, thigh + 1, thigh + 2)
    }
  }
}
world.dispose()
const figures = [...records.values()]
const output = 'research/joints-' + detail + '.json'
await mkdir('research', { recursive: true })
await writeFile(output, JSON.stringify({ detail, times, figures }, null, 2) + '\n')
console.log(output, figures.length, 'rigs,', times.length, 'samples, distances before scene scaling')
for (const joint of ['elbow', 'wrist', 'knee', 'ankle']) {
  let worst
  for (const { joints, key } of figures)
    for (const [label, sample] of Object.entries(joints))
      if (label.startsWith(joint) && (!worst || sample.mm > worst.mm)) worst = { ...sample, key, label }
  if (worst) console.log(worst.label, worst.mm.toFixed(2), 'mm at', worst.time, 's', worst.key)
}
