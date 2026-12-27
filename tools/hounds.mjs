import { surface, crossing } from './mesh-contact.mjs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { locate, bearing } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import { hounds } from '../src/world/wagers/hounds.js'
import { terrainY } from '../src/world/grove.js'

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
  blocks: [],
  block(...p) {
    this.blocks.push(p)
  },
  uniforms: { sink: { value: new T.Vector3() }, soulHem: { value: 0 } },
}
const { root, man, near, far } = hounds(w)
const materials = { defines: { ARTICULATED: 1 }, uniforms: { bones: {} } }
const cast = [man, near, far]
const surfaces = cast.map((actor) => {
  const meshes = []
  actor.traverse((o) => {
    if (!o.isMesh) return
    let bones
    if (o.geometry.attributes.joints) {
      materials.uniforms.bones.value = null
      o.onBeforeRender(null, null, null, null, materials)
      bones = materials.uniforms.bones.value
      assert(bones, o.name)
    }
    meshes.push(surface(o, bones))
  })
  return meshes
})
const expected = ['ruff', 'links', 'gasp', 'whiskers', 'rumble', 'spent', 'plates']
const sounds = []
const pos = new T.Vector3()
w.cue = (key, actor, emitter) => {
  assert.equal(emitter.object, actor)
  locate(emitter, pos)
  assert(pos.distanceTo(root.position) < 3.5)
  sounds.push(key)
}
const frame = (t) => {
  for (const fn of w.animate) fn(t)
  w.scene.updateMatrixWorld()
}
frame(0)
const camera = new T.PerspectiveCamera()
camera.position.copy(root.position).add(new T.Vector3(2.8, 1.56, 0))
camera.lookAt(root.position)
const side = (key) => bearing(camera, locate(w.accents[key].emitter, pos), 7).side
assert(side('links') * side('plates') < 0)
const start = new Map()
root.traverse((o) => start.set(o, o.matrixWorld.clone()))
const lows = [Infinity, Infinity, Infinity]
let farGap = Infinity,
  farRelease = 0
const paws = Array(8).fill(Infinity)
let closest = Infinity,
  release = 0
for (let i = 0; i <= 900; i++) {
  const t = i / 25
  frame(t)
  const point = man.userData.contacts.near
  pos.copy(point).applyMatrix4(man.matrixWorld)
  const d = near.userData.mouth.getWorldPosition(new T.Vector3()).distanceTo(pos)
  closest = Math.min(d, closest)
  release = Math.max(d, release)
  pos.copy(man.userData.contacts.far).applyMatrix4(man.matrixWorld)
  const other = far.userData.mouth.getWorldPosition(new T.Vector3()).distanceTo(pos)
  farGap = Math.min(farGap, other)
  farRelease = Math.max(farRelease, other)
  if (i % 450 === 0)
    for (const [o, m] of start)
      assert(
        o.matrixWorld.elements.every((v, j) => Math.abs(v - m.elements[j]) < 1e-5),
        o.name
      )
  if (i > 450 || i % 5) continue
  for (const [j, parts] of surfaces.entries()) {
    for (const shape of parts) {
      shape.skin()
      for (const v of shape.points) {
        if (v.y > root.position.y + 0.85) continue
        const clearance = v.y - terrainY(ground, v.x, v.z)
        lows[j] = Math.min(lows[j], clearance)
        if (j && clearance < 0.05) {
          const foot =
            4 * (j - 1) +
            (v.x - root.position.x < -0.55 ? 0 : 2) +
            Number(Math.abs(v.z - root.position.z) > 1)
          paws[foot] = Math.min(paws[foot], clearance)
        }
      }
    }
    for (let k = 0; k < j; k++)
      for (const a of surfaces[k])
        for (const b of parts) {
          const hit = crossing(a, b)
          if (hit) {
            const p = hit.point
              .sub(root.position)
              .toArray()
              .map((x) => x.toFixed(3))
            assert.fail(`${hit.a} and ${hit.b} at ${p} t=${t}`)
          }
        }
  }
}
for (const t of [36, 36, 0, 54, 54, 0]) frame(t)
console.log({ cpu, closest, release, farGap, farRelease, paws, lows, sounds: sounds.length })
assert.deepEqual(sounds, [...expected, ...expected])
assert(paws.every((y) => y >= 0 && y < 0.001))
assert(farGap < 0.016 && farRelease > farGap + 0.04)
assert(closest < 0.016 && release > closest + 0.04)
assert(lows.every((y) => y >= 0 && y < 0.026))
