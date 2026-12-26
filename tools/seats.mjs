import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { creation } from '../src/world/creation.js'
import { height } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    paints: [],
    cast: [],
    animate: [],
    after: [],
    block() {},
    r: randomSeed(7934),
    ground: new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16),
  }
  const g = w.ground.attributes.position
  for (let i = 0; i < g.count; i++) g.setY(i, height(g.getX(i), g.getZ(i)))
  creation(w)
  w.scene.updateMatrixWorld()
  const { o } = w.cast[0],
    { position: p, joints: j } = o.geometry.attributes
  const q = new T.Vector3()
  const zones = Array(9).fill(Infinity)
  let low = Infinity
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > 56) continue
    const x = p.getX(i) + 232,
      z = p.getZ(i)
    q.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
    const gap = q.y - terrainY(w.ground, q.x, q.z)
    low = Math.min(low, gap)
    if (gap > 0.04) continue
    assert(
      (j.getX(i) === 0 || j.getZ(i) === 255) && (j.getY(i) === 0 || j.getZ(i) === 0),
      'nonstationary contact'
    )
    // Adam braces on a palm, two thighs and heels. Eve kneels
    // facing left, with her bent shins and the toes of each foot down.
    const k =
      x < 130
        ? 0
        : x < 173
          ? 1 + Number(z > 0)
          : x < 234
            ? 3 + Number(z > 4)
            : x < 295
              ? -1
              : x < 333
                ? 5 + Number(z > -4)
                : 7 + Number(z > -4)
    if (k !== -1) zones[k] = Math.min(gap, zones[k])
  }
  console.log(
    cpu ? 'lite' : 'full',
    'minimum',
    low,
    'supports, mm',
    zones.map((d) => Math.round(1000 * d))
  )
  assert(low > -0.004)
  assert(zones.every((d) => Math.abs(d) < 0.005))
}
