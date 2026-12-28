import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { height, closeUps, views } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { voices } from '../src/acoustics.js'
import { surfaceSampler } from '../src/world/sculpt.js'
import { earMachine } from '../src/world/pinna.js'

const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))

for (const cpu of [true, false]) {
  detail(cpu)
  const paint = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
  const w = {
    cpu,
    ground,
    scene: new T.Scene(),
    animate: [],
    paints: [paint, paint, paint],
    flesh: paint,
    blocks: [],
    block(x, z, r) {
      this.blocks.push([x, z, r])
    },
  }
  const body = earMachine(w)
  const { geometry: g } = body
  for (const attr of Object.values(g.attributes)) assert(attr.array.every(Number.isFinite))
  // The arrow travels through two independent shells. Ray is just outside
  // the shaft, well before the fletching, and must meet four skins.
  const ray = new T.Raycaster(
    new T.Vector3(0.365 - 0.046 * 2, 3.55 - 0.246 * 2, 2),
    new T.Vector3(0.046, 0.246, -1).normalize()
  )
  const hits = ray.intersectObject(new T.Mesh(g, paint))
  console.log(
    'shaft',
    hits.map((h) => h.point.z)
  )
  assert.equal(hits.length, 4)
  assert(hits[0].point.z > hits[1].point.z && hits[1].point.z > 0 && hits[2].point.z < 0)
  for (const start of [
    ...Object.values(views),
    ...Object.values(closeUps).flatMap((o) => Object.values(o)),
  ]) {
    for (const [x, z, r] of w.blocks) assert(Math.hypot(x - start.x, z - start.z) > r + 0.34, start.name)
  }
  assert.equal(w.cast.length, 4)
  assert(w.cast.every((a) => a.additional))
  const calls = voices(w).filter((s) => s.actor)
  assert.deepEqual(
    calls.map((s) => s.name),
    ['huff', 'groan', 'sigh', 'grunt']
  )
  // The same pull both extends the prisoner's wrist and flexes the
  // black sleeve. Test the anchors through the entire gesture.
  for (let i = 0; i <= 390; i++) {
    const t = i / 30
    for (const a of w.cast) a.update(a, t)
    const a = w.cast[0].b[14],
      b = w.cast[3].b[14]
    assert(a.equals(b) && a.elements.every(Number.isFinite))
  }
  const shell = g.clone()
  shell.setIndex(new T.BufferAttribute(g.index.array.slice(0, (cpu ? 67 * 76 : 118 * 134) * 6), 1))
  const cheek = surfaceSampler(shell, 0, 2.2)
  const inside = surfaceSampler(shell.clone().scale(1, 1, -1), 0, 2.2)
  const pos = g.attributes.position
  for (const t of [0, 3.92, 6.5, 9.6, 13]) {
    for (const fn of w.animate) fn(t)
    w.scene.updateMatrixWorld()
    const v = new T.Vector3()
    const pt = new T.Vector3(),
      other = new T.Vector3()
    for (const a of w.cast) {
      a.update(a, t)
      const { position: p, joints: j } = a.o.geometry.attributes
      let terrain = Infinity,
        pushed = 0
      for (let i = 0; i < p.count; i++) {
        const x = j.getX(i),
          y = j.getY(i)
        v.fromBufferAttribute(p, i)
        pt.copy(v)
          .applyMatrix4(a.b[x])
          .lerp(other.copy(v).applyMatrix4(a.b[y]), j.getZ(i) / 255)
        const h = pt.y / body.scale.y
        if (h > 0) {
          const depth = Math.min(cheek(pt.x, h, -1) - pt.z, pt.z + inside(pt.x, h, -1))
          pushed = Math.max(pushed, depth)
        }
        pt.applyMatrix4(a.o.matrixWorld)
        terrain = Math.min(terrain, pt.y - terrainY(ground, pt.x, pt.z))
      }
      assert(terrain >= -0.001, a.o.name + ' below ground ' + terrain)
      assert(pushed <= 0.002, a.o.name + ' through ear ' + pushed)
    }
    let gap = Infinity
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(body.matrixWorld)
      gap = Math.min(gap, v.y - terrainY(ground, v.x, v.z))
    }
    assert(gap >= -0.0001 && gap < 0.001, 'The back lobe must bear on the ground')
    console.log({ cpu, t, gap })
  }
}
