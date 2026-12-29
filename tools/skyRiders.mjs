import assert from 'node:assert/strict'
import { Box3, PerspectiveCamera, Scene, Vector3 } from 'three'
import { randomSeed } from '../src/paint.js'
import { skies } from '../src/world/carousel.js'
import { framing } from '../src/world/framing.js'
import { closeUps } from '../src/world/map.js'
import { createScene } from './lib/scene.js'
import { failPose, surface, partition } from './lib/contacts.mjs'

function intersects(box, node) {
  if (!box.intersectsBox(node.bounds)) return false
  if (node.items) return node.items.some(({ tri }) => box.intersectsTriangle(tri))
  return intersects(box, node.lo) || intersects(box, node.hi)
}

// In the painted view the chimera is left of the pink tower and the
// angler is between that tower and the bud. Keep the other riders off
// the crescent, the fountain spire and the high needle of the right bowl.
const plate = closeUps.rivers.plate
const lens = framing('rivers', plate)
const eye = new PerspectiveCamera(lens.angle(1100 / 490), 1100 / 490, 0.04, 320)
eye.position.copy(plate)
eye.rotation.set(plate.pitch, plate.yaw, 0, 'YXZ')
const camera = lens.capture(eye)
camera.updateMatrixWorld()
function checkSilhouette(box, i) {
  const screen = box
    .clone()
    .applyMatrix4(camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse))
  const left = 0.5 + screen.min.x / 2,
    right = 0.5 + screen.max.x / 2
  if (i === 0) assert(right < 0.15)
  else if (i === 1) assert(left > 0.19 && right < 0.34)
  else if (i <= 4) assert(left > 0.85 && left < 1)
  else assert(right < 0 || left > 1)
}

for (const cpu of [true, false]) {
  // Conservative envelopes include the foliage and inhabited galleries.
  const roofs = []
  for (const key of ['rivers', 'crystal']) {
    const workshop = createScene(key, { cpu })
    workshop.pose(0)
    workshop.scene.traverse((part) => {
      if (!part.isMesh || part.isInstancedMesh) return
      const box = new Box3()
        .setFromBufferAttribute(part.geometry.attributes.position)
        .applyMatrix4(part.matrixWorld)
      if (box.max.y <= 12) return
      // A single box around the sphere extends its low thorns all the
      // way to the tip of the spire. Compare against real roof triangles.
      const mesh = surface(part)
      mesh.skin()
      mesh.tris = mesh.tris.filter(({ tri: { a, b, c } }) => Math.max(a.y, b.y, c.y) > 12)
      if (!mesh.tris.length) return
      partition(mesh)
      roofs.push([part.name, mesh.tree])
    })
  }
  for (const name of [
    'Полый розовый дворец',
    'Лазурный бутон',
    'Фонтан четырёх рек',
    'Дворец с месяцем',
    'Сфера с шипами',
  ])
    assert(
      roofs.some(([id]) => id === name),
      name
    )
  const w = { cpu, scene: new Scene(), cast: [], paints: [], animate: [], after: [], r: randomSeed(254) }
  skies(w)
  for (const finish of w.after) finish()
  const mounts = w.scene.children.filter((o) =>
    /^(Химера с добычей|Рыба с рыболовом|Летучая рыба)$/.test(o.name)
  )
  assert.equal(mounts.length, 7)
  assert.equal(w.cast.length, mounts.length)
  const boxes = mounts.map(() => new Box3())
  const delta = new Vector3()
  // One full orbit with independent strokes and bobbing. Test both tips of
  // the wings, passengers, the line and bait as a group with each mount.
  for (let frame = 0; frame <= Math.ceil(((2 * Math.PI) / 0.086) * 12); frame++) {
    const t = frame / 12
    for (const step of w.animate) step(t)
    w.scene.updateMatrixWorld()
    for (const [i, mount] of mounts.entries()) {
      const rider = w.cast[i]
      delta.subVectors(rider.o.position, mount.position)
      assert(Math.hypot(delta.x, delta.z) < 1e-6)
      assert(Math.abs(delta.y / mount.scale.y - (i ? 0.47 : 0.52) / 1.26) < 1e-6)
      const box = boxes[i].setFromObject(mount).expandByObject(rider.o)
      if (frame === 0) checkSilhouette(box, i)
      assert(box.min.y > 12)
      for (const [name, roof] of roofs) {
        if (intersects(box, roof)) failPose(name, t, [rider.key], mount.position)
      }
      for (let j = 0; j < i; j++) {
        if (box.intersectsBox(boxes[j]))
          failPose('Sky riders', t, [rider.key, w.cast[j].key], mount.position)
      }
    }
  }
  console.log(cpu ? 'lite' : 'full', roofs.length, 'roof envelopes clear for seven riders')
}
