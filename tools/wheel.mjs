import assert from 'node:assert/strict'
import * as T from 'three'
import { westBank } from '../src/world/procession/westBank.js'
import { detail } from '../src/forms.js'
import { locate, paddleWash } from '../src/acoustics.js'
import { surface, partition } from './mesh-contact.mjs'
import { worldClock } from '../src/world/clock.js'
import { closeUps } from '../src/world/map.js'

const cpu = !process.argv.includes('--full')
detail(cpu)
const w = {
  scene: new T.Scene(),
  cpu,
  paints: [],
  animate: [],
  blocks: [],
  block(...p) {
    this.blocks.push(p)
  },
  perform() {
    this.scene.updateMatrixWorld()
  },
  uniforms: { t: { value: 0 } },
}
const { guide, beast, horseman, pier, wheel } = westBank(w)
const { mouth, feet, seat } = beast.userData
const { rider, bearing, lowerGrip, upperGrip, tip } = horseman
const point = (o) => o.getWorldPosition(new T.Vector3())
const frame = (t) => {
  for (const animate of w.animate) animate(t)
  w.perform()
}
const events = []
const cycle = 21.8
frame(0)
const poses = () =>
  [
    guide.mouth,
    guide.grip,
    guide.button,
    mouth,
    seat,
    bearing,
    horseman.mouth,
    lowerGrip,
    upperGrip,
    tip,
    wheel,
  ].map((o) => o.matrixWorld.toArray())
const initial = poses()
const clock = worldClock(w, 'still')
const stopped = () => clock.tick(0.13, undefined, () => {})
stopped()
w.cue = (key, o, emitter) => {
  assert.equal(o, emitter.object)
  const p = locate(emitter, new T.Vector3())
  if (key === 'millBlade') assert(Math.abs(p.y) < 1e-6)
  else if (key === 'millAxle') assert(Math.abs(p.y - 1.968) < 1e-6)
  else assert(p.y > 1.565 && p.y < 3.1)
  events.push(key)
}
for (let i = 0; i < 12; i++) stopped()
assert.deepEqual(poses(), initial)
assert.equal(events.length, 0)
for (let step = 1; step <= 436; step++) {
  frame(step * 0.05)
  assert(point(bearing).distanceTo(point(seat)) < 1e-6)
  assert(Math.abs(point(lowerGrip).distanceTo(point(upperGrip)) - 0.229) < 1e-6)
  const pole = new T.Line3(point(lowerGrip), point(tip))
  const hand = point(upperGrip)
  assert(pole.closestPointToPoint(hand, true, new T.Vector3()).distanceTo(hand) < 1e-6)
  if (step === 155)
    assert(
      point(mouth).distanceTo(
        new T.Vector3().setFromMatrixPosition(new T.Matrix4().fromArray(initial[3]))
      ) > 0.01
    )
}
assert.equal(events.filter((k) => k === 'millBlade').length, 20)
assert.deepEqual(
  events.filter((k) => k !== 'millBlade'),
  ['millAxle', 'pullCord', 'pullBreath', 'poleBreath', 'tailSnort', 'millAxle', 'poleSlip']
)
for (const [i, pose] of poses().entries())
  assert(pose.every((v, k) => Math.abs(v - initial[i][k]) < 1e-6))
w.cue = null
const down = new T.Vector3(0, -1, 0)
for (const foot of [...feet, ...guide.feet]) {
  const p = point(foot)
  const ray = new T.Raycaster(p.addScaledVector(down, -0.05), down)
  const hit = ray.intersectObject(pier, false)[0]
  assert(hit && Math.abs(hit.distance - 0.05) < 0.0001, foot.name)
}
for (const label of ['wheel', 'pole', 'tail', 'puller']) {
  const { x, z } = closeUps.fire[label]
  assert(
    w.blocks.every(([u, v, r]) => Math.hypot(x - u, z - v) > r + 0.4),
    label
  )
}
const models = [guide.group, beast, rider].map((root) => {
  const entries = []
  root.traverse((o) => {
    if (!o.isMesh) return
    const s = surface(o)
    s.skin()
    s.hit = partition(s)
    s.name = o.name
    entries.push(s)
  })
  return entries
})
const phases = [
  0, 1.09, 2.24, 3.5, 4.18, 4.38, 4.7, 5.18, 6.12, 6.68, 7.56, 7.71, 7.96, 8.24, 9.75, 10.33, 11.24,
  12.89, 13.3, 14.61, 15.22, 16.91, 17.78, 18.11, 19.1, 20.84, 21.8,
]
for (const t of phases) {
  frame(t)
  for (const group of models) for (const s of group) s.skin()
  for (const group of models.slice(0, 2)) {
    const floor = Math.min(...group.map((s) => s.box.min.y))
    assert(Math.abs(floor - 1.565) < 0.001, floor)
  }
  for (const [i, group] of models.entries()) {
    for (const a of group) {
      for (const previous of models.slice(0, i))
        for (const b of previous) {
          const hit = a.hit(b)
          if (!hit) continue
          assert(
            a.name === 'Сутулый торс всадника' &&
              b.name === 'Хребет и лопатки' &&
              hit.point.distanceTo(point(seat)) < 0.04,
            [t, a.name, b.name, hit.point.toArray()]
          )
        }
    }
  }
  // Check the jaw against the back at full flexion, and the pole
  // carrier's head against either upper arm during the turn.
  const [small, , man] = models
  for (const [group, a, b] of [
    [small, 'Подбородок', 'Сутулая спина'],
    [small, 'Вытянутое плечо', 'Прижатые к земле ноги'],
    [man, 'Голова с двумя остриями', 'Плечо всадника'],
    [man, 'Предплечье всадника', 'Сутулый торс всадника'],
    [man, 'Шест с тёмным диском', 'Ноги верхом'],
    [man, 'Нижний хват шеста', 'Ноги верхом'],
  ])
    for (const x of group.filter((s) => s.name === a))
      for (const y of group.filter((s) => s.name === b)) assert(!x.hit(y), [t, a, b])
}
for (const sampleRate of [44100, 48000]) {
  const buffer = paddleWash({
    sampleRate,
    createBuffer(_, n) {
      const data = new Float32Array(n)
      return { getChannelData: () => data }
    },
  })
  const samples = buffer.getChannelData(0)
  const peak = samples.reduce((a, v) => Math.max(a, Math.abs(v)), 0)
  assert(peak > 0.1 && peak < 1 && Math.abs(samples.at(-1)) < 0.01)
}
console.log({ cpu, phases: phases.length, events: events.length, seconds: cycle })
