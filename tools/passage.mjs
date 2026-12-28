import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import horn from '../src/world/scenes/throne.js'
import { prince } from '../src/world/prince.js'
import { period } from '../src/world/cycle.js'
import { crossing, surface } from './mesh-contact.mjs'

// Test the moving skin itself, including the bridge and the aperture,
// instead of estimating clearance from an undeformed circular hem.
const cpu = !process.argv.includes('--full')
detail(cpu)
const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
const w = {
  cpu,
  ground,
  scene: new T.Scene(),
  paints: [],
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
prince(w, 1718, 835)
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
let frames = 0
for (let i = 0; i <= period * hz; i++) {
  const t = i / hz
  if (t > 0 && (t < 4 || t > 28)) continue
  frames++
  for (const f of w.animate) f(t)
  for (const a of actors) a.update(a, t)
  w.scene.updateMatrixWorld()
  if (shell.visible) wrap.skin()
  for (const [index, a] of actors.entries()) {
    if (!a.o.visible || (index > 1 && (!shell.visible || t < 14.5 || t > 21.24))) continue
    const model = models[index]
    model.skin()
    if (index < 2) {
      for (const p of model.points) {
        v.copy(p).sub(origin)
        if (v.y > 6.23 && v.y < 7.34 && v.x * v.x + v.z * v.z >= 1.269 ** 2)
          assert.fail('Shoulder through seat at ' + t)
      }
    }
    if (shell.visible) {
      const hit = crossing(model, wrap)
      if (hit)
        assert.fail(
          hit.a + ' through blue film at ' + t + ' s: ' + hit.point.sub(origin).toArray().join(' ')
        )
    }
  }
  if (lower.visible && upper.visible) {
    const hit = crossing(models[0], models[1])
    assert(!hit, 'Prisoners crossed at ' + t + ' s, ' + hit?.a + ' and ' + hit?.b)
  }
}
console.log(frames, 'poses, separate prisoners, blue film clear of all five figures, seat clear')
