import { strands, clusters } from '../src/world/distant.js'
import { distanceDetail } from '../src/world/distance.js'
import { land } from '../src/world/land.js'
import { entrance, height } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import assert from 'node:assert/strict'
import * as T from 'three'
import { randomSeed } from '../src/paint.js'
import { detail } from '../src/forms.js'
import { spires } from '../src/world/eden.js'
import horizon from '../src/world/scenes/horizon.js'

function index(scene) {
  const bins = new Map()
  const code = (x, y, z) => x * 10000 + y * 100 + z
  const box = new T.Box3(),
    hit = new T.Vector3()
  scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return
    const {
      index,
      attributes: { position: p },
    } = o.geometry
    const point = (i) =>
      new T.Vector3().fromBufferAttribute(p, index ? index.getX(i) : i).applyMatrix4(o.matrixWorld)
    for (let j = 0; j < (index?.count ?? p.count); j += 3) {
      const tri = new T.Triangle(point(j), point(j + 1), point(j + 2))
      if (tri.getArea() < 1e-10) continue
      box.setFromPoints([tri.a, tri.b, tri.c]).expandByScalar(0.61)
      if (box.max.y < 4.75 || box.min.z > -38 || box.max.z < -56 || box.min.x > -32) continue
      const lo = box.min.floor(),
        hi = box.max.floor()
      for (let x = lo.x; x <= hi.x; x++)
        for (let y = lo.y; y <= hi.y; y++)
          for (let z = lo.z; z <= hi.z; z++) {
            const k = code(x, y, z)
            if (!bins.has(k)) bins.set(k, [])
            bins.get(k).push(tri)
          }
    }
  })
  return (p) => {
    const bin = bins.get(code(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)))
    let gap = 0.61
    if (bin) for (const tri of bin) gap = Math.min(gap, tri.closestPointToPoint(p, hit).distanceTo(p))
    return gap
  }
}

function openMouths(gold) {
  const ray = new T.Raycaster()
  ray.far = 12
  for (const side of [-1, 1]) {
    ray.ray.direction.set(0, 0, -side)
    for (const [x, y, open] of [
      [0.8, 4.51, true],
      [-0.9, 4.51, false],
      [-0.2, 8.12, true],
      [1.14, 8.12, false],
    ]) {
      ray.ray.origin.set(x, y, 6 * side).add(gold.position)
      assert.equal(ray.intersectObject(gold).length === 0, open, [x, y, side])
    }
  }
}

function behindMouth(w, gold, flight) {
  const { x, y, z } = entrance('horizon', 'gold')
  const eye = new T.Vector3(x, y, z)
  const ray = new T.Raycaster()
  const m = new T.Matrix4()
  const bird = new T.Vector3()
  const direction = new T.Vector3()
  const foreground = w.scene.children.filter((o) => !o.isInstancedMesh)
  // Follow the same instance behind the rock from the painted side.
  for (const [t, inMouth, visible] of [
    [22.5, true, false],
    [23, true, true],
    [24.5, false, false],
    [25.5, false, true],
  ]) {
    w.animate.forEach((f) => f(t))
    flight.getMatrixAt(51, m)
    bird.setFromMatrixPosition(m).add(flight.position)
    assert(bird.z < gold.position.z - 0.3)
    const lipZ = gold.position.z + 2.85
    const fraction = (eye.z - lipZ) / (eye.z - bird.z)
    const u = eye.x + fraction * (bird.x - eye.x) - gold.position.x
    const v = eye.y + fraction * (bird.y - eye.y) - gold.position.y
    assert.equal(((u + 0.43) / 0.9) ** 2 + ((v - 8.04) / 0.91) ** 2 < 1, inMouth, t)
    ray.set(eye, direction.subVectors(bird, eye).normalize())
    ray.far = eye.distanceTo(bird)
    if (visible) assert.equal(ray.intersectObjects(foreground).length, 0, t)
    else assert(ray.intersectObject(gold).length > 0, t)
  }
}

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    block() {},
    paints: [],
    animate: [],
    after: [],
    r: randomSeed(7934),
  }
  w.height = height
  land(w)
  // Only the north-west grove reaches the flight corridor.
  for (const o of [...w.scene.children]) {
    o.geometry.computeBoundingBox()
    const b = o.geometry.boundingBox
    if (b.min.x < -80 || b.max.x > -30 || b.min.z > -39 || b.max.z < -55) w.scene.remove(o)
  }
  spires(w)
  horizon(w)
  strands(w)
  w.after.forEach((f) => f())
  w.scene.updateMatrixWorld()
  const feet = []
  w.scene.traverse((o) => {
    if (!o.name.startsWith('Лапки · У золотой скалы')) return
    const p = o.geometry.attributes.position,
      q = new T.Vector3()
    let low = Infinity
    for (let j = 0; j < p.count; j++) {
      q.fromBufferAttribute(p, j).applyMatrix4(o.matrixWorld)
      low = Math.min(low, q.y - terrainY(w.ground, q.x, q.z))
    }
    assert(Math.abs(low) < 0.025, o.name + ' ' + low)
    const at = o.getWorldPosition(q)
    assert(Math.hypot(q.x + 64, q.z + 46.56) > 6.22, o.name)
    for (const other of feet) assert(other.distanceTo(at) > 0.81)
    feet.push(at)
  })
  assert.equal(
    feet.length,
    clusters.reduce((n, c) => n + c[2], 0)
  )
  const gap = index(w.scene)
  const flights = w.scene.children.filter((o) => o.isInstancedMesh)
  assert.deepEqual(
    flights.map((o) => o.count),
    [102, 73, 52]
  )
  const marks = flights.flatMap((o) =>
    Array.from({ length: o.count }, (_, i) => ({
      o,
      i,
      p: new T.Vector3(),
      min: 1,
      max: -1,
      from: null,
      moved: 0,
    }))
  )
  const m = new T.Matrix4()
  let rock = 0.61,
    white = 100,
    nearest = 100,
    where
  const beat = new Set()
  for (let tick = 0; tick <= 680; tick++) {
    const t = tick / 20
    for (const f of w.animate) f(t)
    for (const [j, b] of marks.entries()) {
      const { o, i, p } = b
      o.getMatrixAt(i, m)
      p.setFromMatrixPosition(m).add(o.position)
      b.from ??= p.clone()
      b.moved = Math.max(b.moved, b.from.distanceTo(p))
      const d = gap(p)
      if (d < rock) {
        rock = d
        where = [j, t, ...p.toArray()]
      }
      for (let k = 0; k < j; k++) {
        const dist = marks[k].p.distanceToSquared(p)
        if (j >= 175) white = Math.min(white, dist)
        else nearest = Math.min(nearest, dist)
      }
      const { stroke } = o.geometry.attributes
      b.min = Math.min(b.min, stroke.getX(i))
      b.max = Math.max(b.max, stroke.getX(i))
      if (tick === 0) beat.add(stroke.getX(i) + ',' + stroke.getY(i))
    }
    if (tick % 50 === 0) {
      const saved = flights.map((o) => [
        o.instanceMatrix.array.slice(),
        o.geometry.attributes.stroke.array.slice(),
      ])
      w.animate.forEach((f) => f(t))
      flights.forEach((o, i) => {
        assert.deepEqual(o.instanceMatrix.array, saved[i][0])
        assert.deepEqual(o.geometry.attributes.stroke.array, saved[i][1])
      })
    }
  }
  console.log(
    cpu ? 'lite' : 'full',
    marks.length,
    'birds',
    rock,
    'to rock and trees (capped at .61)',
    Math.sqrt(nearest),
    'between centres, white',
    Math.sqrt(white),
    where ?? 'clear'
  )
  const gold = w.scene.getObjectByName('Золотая скала со стаей птиц')
  behindMouth(w, gold, flights[0])
  const near = gold.geometry
  // Use a separate scene handle for the single LOD target.
  const test = { scene: new T.Scene(), dispose() {} }
  test.scene.add(gold)
  distanceDetail(test)
  const origin = gold.position.clone()
  const counts = []
  for (const [i, d] of [0, 43, 88, 0].entries()) {
    test.detailAt(origin.clone().add(new T.Vector3(0, 0, d)), i)
    counts.push(gold.geometry.index.count)
    assert.equal(gold.geometry.attributes.position, near.attributes.position)
    openMouths(gold)
  }
  assert(counts[0] > counts[1] && counts[1] > counts[2] && counts[0] === counts[3], counts)
  test.dispose()
  assert.equal(beat.size, 227)
  assert(marks.every((b) => b.moved > 8 && b.max - b.min > 1.4))
  assert(rock > 0.54 && nearest > 0.74 ** 2 && white > 0.85 ** 2)
}
