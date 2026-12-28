import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import horn from '../src/world/scenes/throne.js'
import { prince } from '../src/world/prince.js'
import { period } from '../src/world/cycle.js'
import { crossing, surface } from './mesh-contact.mjs'

// Check the two skinned meshes independently of the depth buffer. The
// rim test uses the minor axis and the most contracted fold of the shader.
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

const { lower, upper, shell } = w.judgement
const origin = shell.position.clone()
const actors = [lower, upper].map((o) => w.cast.find((a) => a.o === o))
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
  const { hollow, aperture } = shell.material.uniforms
  const radius =
    (0.542 * (1 - 0.837 * hollow.value) + 0.71 * aperture.value) *
    Math.min(shell.scale.x, 0.968 * shell.scale.z)
  for (const [index, a] of actors.entries()) {
    if (!a.o.visible) continue
    const model = models[index]
    model.skin()
    let maxHem = 0,
      maxBore = 0
    for (const p of model.points) {
      v.copy(p).sub(origin)
      const r = Math.sqrt(v.x * v.x + v.z * v.z)
      if (v.y > 6.23 && v.y < 7.34) maxBore = Math.max(maxBore, r)
      if (Math.abs(p.y - shell.position.y - 3.19 * shell.scale.y) < 0.043) maxHem = Math.max(maxHem, r)
    }
    assert(maxBore < 1.269, 'Shoulder through seat at ' + t)
    assert(maxHem < radius, 'Hem too tight at ' + t + ' for ' + a.o.name + ' by ' + (maxHem - radius))
  }
  if (lower.visible && upper.visible) {
    const hit = crossing(...models)
    assert(!hit, 'Prisoners crossed at ' + t + ' s, ' + hit?.a + ' and ' + hit?.b)
  }
}
console.log(frames, 'poses, separate prisoners, rim and chair clear')
