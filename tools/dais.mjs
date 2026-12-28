import { dais } from '../src/world/abyss/dais.js'
import { throneScale } from '../src/world/stature.js'
import { flights, period, waterline } from '../src/world/cycle.js'
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { height, base, X, Z } from '../src/world/map.js'
const cpu = !process.argv.includes('--full')
detail(cpu)
const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
const w = {
  scene: new T.Scene(),
  cpu,
  ground,
  paints: [],
  animate: [],
  after: [],
  block() {},
  uniforms: {
    sink: { value: new T.Vector3() },
    soulHem: { value: 0 },
    soulSeat: { value: 0 },
    arrival: { value: 1 },
    secondCaptive: { value: 0 },
  },
}

const strikes = []
w.chime = (x, z, slot, y) => strikes.push(new T.Vector3(x, y, z))
dais(w, 1718, 835)
for (const f of w.after) f()
const { flow, coins, shell } = w.judgement
const sink = w.uniforms.sink.value
const surface = flow.pool.getWorldPosition(new T.Vector3())
assert(Math.abs(sink.z - 1.536 * throneScale) < 1e-7)
assert(
  surface.distanceTo(new T.Vector3(X(1718), base(1718, 835) + waterline * throneScale, Z(835))) < 1e-6
)
// Compare rendered discs and the spatial audio emitter at the exact
// frame of each impact, with the assembled throne's parent transform.
const times = new Set([0, 22, 24, period, ...flights.map((f) => f.t)])
for (let i = 1; i < period * 10; i++) times.add(i / 10)
for (const t of [...times].sort((a, b) => a - b)) {
  for (const fn of w.animate) fn(t)
  const hit = flights.find((f) => f.t === t)
  if (hit) {
    const coin = coins[hit.k]
    const at = coin.getWorldPosition(new T.Vector3())
    assert(coin.visible)
    assert(Math.abs(at.y - surface.y) < 1e-6)
    assert(at.distanceTo(surface) < sink.z)
    assert(at.distanceTo(strikes.at(-1)) < 1e-6)
  }
  if (t === 22) assert(!shell.visible)
  if (t === 0 || t === 24 || t === period) assert(shell.visible)
}
assert.equal(strikes.length, flights.length)
console.log(strikes.length, 'strikes on the scaled pool and a full shell cycle')
