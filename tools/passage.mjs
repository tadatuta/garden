import { terrain as makeTerrain } from './lib/terrain.mjs'
import * as T from 'three'
import { beginScene, resumeCast } from '../src/world/identity.js'
import { detail } from '../src/forms.js'
import horn from '../src/world/scenes/throne.js'
import { prince } from '../src/world/prince.js'
import { period, waterline } from '../src/world/cycle.js'
import { assertClear, crossing, failPose, surface } from './lib/contacts.mjs'

// Test the moving skin itself, including the bridge and the aperture,
// instead of estimating clearance from an undeformed circular hem.
const cpu = !process.argv.includes('--full')
detail(cpu)
const ground = makeTerrain()
const w = {
  cpu,
  ground,
  scene: new T.Scene(),
  paints: [],
  cast: [],
  animate: [],
  after: [],
  block() {},
  uniforms: {
    sink: { value: new T.Vector3() },
    soulSeat: { value: 0 },
    soulHem: { value: 0 },
    arrival: { value: 1 },
  },
}
beginScene(w, 'throne')
resumeCast(w, 145, 4)
prince(w, 1718, 835)
beginScene(w, 'scenes/throne')
horn(w)
for (const f of w.after) f()
w.scene.updateMatrixWorld()

const { lower, upper, shell, left, right, hood } = w.judgement
const origin = shell.position.clone()
const wrap = surface(shell)
const actors = [lower, upper, left, right, hood].map((o) => w.cast.find((a) => a.o === o))
const models = actors.map((a) => surface(a.o, a.b))
const v = new T.Vector3()
const hz = 15
// Sample the painted hold, contact and release events, and regressions
// at the return of the next pair. The dense pass also checks between events.
const quick = process.argv.includes('--quick')
const times = quick
  ? [
      0,
      13.7,
      15.745,
      17.26,
      18.3,
      19.14,
      19.76,
      20.43,
      21.17,
      22,
      22 + 6 / 15,
      22 + 7 / 15,
      22 + 10 / 15,
      23.47,
      26 + 13 / 15,
      28,
    ]
  : Array.from({ length: period * hz + 1 }, (_, i) => i / hz).filter((t) => !t || (t >= 4 && t <= 28))
const positions = shell.geometry.attributes.position
const previous = new Float64Array(positions.count)
let visible = false
for (const t of times) {
  for (const f of w.animate) f(t)
  for (const a of actors) a.update(a, t)
  w.scene.updateMatrixWorld()
  if (t === 22 && shell.visible) failPose('Pit did not clear', t, [shell.name], origin)
  if (shell.visible) {
    wrap.skin()
    let top = -Infinity
    for (let i = 0; i < positions.count; i++) {
      const y = wrap.points[i].y
      top = Math.max(top, y)
      if (!Number.isFinite(y) || (visible && y > previous[i] + 1e-6))
        failPose('Backflow at vertex ' + i, t, [shell.name], wrap.points[i])
      previous[i] = y
    }
    if (t >= 19.7 && t < 22 && top >= origin.y + 6.29)
      failPose('Film still anchored to seat', t, [shell.name], origin)
  } else if (visible && t <= 22) {
    const prior = Math.max(...previous)
    if (prior > origin.y + waterline + 0.6)
      failPose('Film disappeared above water', t, [shell.name], origin)
  }
  visible = shell.visible
  for (const [index, a] of actors.entries()) {
    if (!a.o.visible || (index > 1 && (!shell.visible || t < 14.5 || t > 21.24))) continue
    const model = models[index]
    model.skin()
    if (index < 2) {
      for (const p of model.points) {
        v.copy(p).sub(origin)
        if (v.y > 6.23 && v.y < 7.34 && v.x * v.x + v.z * v.z >= 1.269 ** 2)
          failPose('Shoulder through seat', t, [a.o.name, 'seat'], p)
      }
    }
    if (shell.visible) assertClear(crossing(model, wrap), t)
  }
  if (lower.visible && upper.visible) assertClear(crossing(models[0], models[1]), t)
}
console.log(times.length, 'poses, separate prisoners, blue film clear of all five figures, seat clear')
