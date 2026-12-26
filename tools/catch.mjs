import { ready, walker } from '../src/walker.js'
import assert from 'node:assert/strict'
import * as T from 'three'
import { voices } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { height } from '../src/world/map.js'
import { race } from '../src/world/carousel.js'
import { perform } from '../src/world/rig.js'
import { groundAnimals } from '../src/world/footing.js'

const cpu = !process.argv.includes('--full')
detail(cpu)
const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
const w = {
  cpu,
  ground,
  scene: new T.Scene(),
  height,
  animate: [],
  mounts: [],
  r: randomSeed(254),
  paints: [],
  cast: Array(246),
  block() {},
}
race(w, 1, 1)
w.cast = w.cast.slice(246)
w.scene.updateMatrixWorld()
groundAnimals(w)
// Two hands supporting a live fish at different heights. Sample the
// skinned palms against the real sections of the fish, in its own frame.
const [lion, rider] = w.cast
assert.equal(lion.beast.kind, 'lion')
const tracks = voices(w).filter((s) => s.actor)
assert.deepEqual(
  tracks.map((s) => s.name),
  ['purr', 'sigh']
)
assert(tracks.every((s) => s.event && s.cue))
const fish = w.resonators.herring.parent
const mesh = fish.geometry.attributes.position
const body = rider.o.geometry.attributes
const { position: fur, joints: bones } = lion.o.geometry.attributes
const points = [[], []]
for (let i = 0; i < body.position.count; i++) {
  const slot = body.joints.getX(i)
  if (slot === 15 || slot === 18) points[slot === 15 ? 0 : 1].push(i)
}
const sections = cpu ? 24 : 40
const C = new T.Vector3(),
  D = C.clone(),
  eye = C.clone()
const inverse = new T.Matrix4()
const crown = []
for (let i = 0; i < fur.count; i++) if (fur.getY(i) > 1.88) crown.push(i)
const shader = { defines: { ARTICULATED: true }, uniforms: { bones: {} } }
fish.onBeforeRender(null, null, null, null, shader)
const skin = shader.uniforms.bones.value
// Measure to the faces, not the stations of the coarse mobile mesh.
const belly = [4, 8].map((start) => {
  const flat = []
  const pt = (n) => new T.Vector3().fromBufferAttribute(mesh, n)
  for (let i = start; i < start + 2; i++)
    for (let j = 0; j < sections; j++) {
      const k = i * sections + j,
        n = i * sections + ((j + 1) % sections)
      if (mesh.getY(k) > 0) continue
      flat.push(
        new T.Triangle(pt(k), pt(n), pt(k + sections)),
        new T.Triangle(pt(n), pt(n + sections), pt(k + sections))
      )
    }
  return flat
})
let snaps = 0,
  gap = Infinity,
  contact = 0,
  rise = 0
const [cycle, cue] = rider.character.cue
w.cue = (name, at) => {
  assert.equal(name, 'herring')
  assert.equal(at, w.resonators.herring)
  assert(at.parent === fish)
  snaps++
}
for (let i = 0; i <= 720; i++) {
  const t = i / 20
  for (const move of w.animate) move(t)
  w.scene.updateMatrixWorld()
  perform(w, t, eye)
  fish.updateMatrix()
  inverse.copy(fish.matrix).invert()
  assert(skin.every((m) => m.elements.every(Number.isFinite)))
  if (i % 15 && Math.abs((t % cycle) - cue) > 0.6) continue
  for (const k of crown) {
    const at = C.fromBufferAttribute(fur, k)
    const y = at
      .applyMatrix4(lion.b[bones.getX(k)])
      .lerp(D.fromBufferAttribute(fur, k).applyMatrix4(lion.b[bones.getY(k)]), bones.getZ(k) / 255)
      .applyMatrix4(inverse).y
    gap = Math.min(gap, -0.234 - y)
  }
  inverse.multiply(rider.o.matrix)
  for (const [j, ids] of points.entries()) {
    let closest = Infinity

    for (const k of ids) {
      const joint = body.joints
      C.fromBufferAttribute(body.position, k)
        .applyMatrix4(rider.b[joint.getX(k)])
        .lerp(
          D.fromBufferAttribute(body.position, k).applyMatrix4(rider.b[joint.getY(k)]),
          joint.getZ(k) / 255
        )
        .applyMatrix4(inverse)
      for (const face of belly[j])
        closest = Math.min(closest, C.distanceToSquared(face.closestPointToPoint(C, D)))
    }
    contact = Math.max(contact, Math.sqrt(closest))
  }
  rise = Math.max(rise, rider.fishBeat(t))
}
console.log('Lion clearance, hand distance, startles', gap, contact, snaps)
assert(gap > 0)
assert(contact < 0.012)
assert(rise > 0.99)
assert.equal(snaps, 2)

// Descend over the caudal tuft and over the snout in two directions.
// Landing must choose free ground beyond the live silhouette.
await ready
w.blocks = []
w.bounds = { xmin: -94, xmax: 94, zmin: -83, zmax: 115 }
const group = lion.o.parent
const camera = new T.PerspectiveCamera()
group.position.set(0, 0, 0)
const motor = walker(w, camera, { x: 0, z: 5 })
for (const yaw of [0, Math.PI * 0.47]) {
  group.rotation.set(0, yaw, 0)
  group.updateMatrixWorld()
  for (const [forward, side, radius] of [lion.beast.bounds[1], lion.beast.bounds.at(-1)]) {
    const start = group.localToWorld(new T.Vector3(forward, 0, side))
    motor.arrive({ x: start.x, z: start.z, y: 6, flight: true })
    motor.toggleFlight()
    for (let k = 0; k < 170; k++) motor.tick(1 / 60)
    assert(!motor.flying)
    assert(
      Math.hypot(camera.position.x - start.x, camera.position.z - start.z) > radius * group.scale.x + 0.29
    )
  }
}
motor.dispose()
console.log('Tail and fish landing clearance OK')
