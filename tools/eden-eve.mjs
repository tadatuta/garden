import assert from 'node:assert/strict'
import { Box3, PlaneGeometry, Vector3 } from 'three'
import { detail } from '../src/forms.js'
import { Study } from '../src/world/art.js'
import { eve } from '../src/world/eve.js'
import { terrainY } from '../src/world/grove.js'
import { X, Z, base, height } from '../src/world/map.js'
import { portrait } from '../src/world/portrait.js'
import { palette } from '../src/world/rig.js'
import { seat } from '../src/world/seat.js'
import { sitter } from '../src/world/sitters.js'

const ground = new PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const terrain = ground.attributes.position
for (let i = 0; i < terrain.count; i++) terrain.setY(i, height(terrain.getX(i), terrain.getZ(i)))

const scale = 0.044
for (const cpu of [true, false]) {
  detail(cpu)
  const f = new Study({ cpu, ground }, 230, 830, 'Ева', 232, 835)
  sitter(f, true, 0xf0d7b5)
  const skinParts = f.shapes.length
  portrait(f, f.p(315, 689, 3 + 10.81 * 0.13), 2, [0.204, -0.994, -0.084], {
    size: 13.38,
    skin: 0xf0d7b5,
    wig: 0xb2853d,
    length: 72 / 13.38 - 0.16,
    hero: true,
  })
  const [face] = f.faces
  const bow = eve(f, 0, face)
  const point = new Vector3()
  const wrist = new Vector3(...f.p(272, 736, 22))
  const toes = [new Box3(), new Box3()]
  const clasp = []
  const iris = point.set(-0.24, face.eyeline, 0.7).multiplyScalar(face.h).applyMatrix4(face.frame).clone()
  const b = palette(35)
  const down = (v) =>
    point
      .copy(v)
      .applyMatrix4(b[face.slot + 2])
      .applyMatrix4(b[face.slot].clone().invert())
      .applyMatrix4(face.inverse).y

  for (const g of f.shapes.slice(0, skinParts)) {
    const { position: p, joints: j } = g.attributes
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i)
      if (point.distanceTo(wrist) < 3.15) {
        const w = (j?.getZ(i) ?? 0) / 255
        const first = j?.getX(i) ?? 0,
          second = j?.getY(i) ?? 0
        clasp.push({ vertex: point.clone(), w, first, second })
      }
      if (point.x + f.ox > 334 && f.oy - point.y > 824) toes[Number(point.z > -4)].expandByPoint(point)
    }
  }
  assert(clasp.length > 50, 'the carpus and adjacent forearm are sampled')
  assert(!toes.some((box) => box.isEmpty()))
  assert(toes[0].min.y - toes[1].min.y > 7, 'the near toes extend lower')
  assert(toes[0].max.x < toes[1].min.x, 'the far toes fold inward clear of the near toes')

  let eyelidTravel = 0,
    irisDrop = 0,
    rest
  const skinned = new Vector3(),
    alternate = new Vector3()
  for (let frame = 0; frame <= 520; frame++) {
    b[face.slot].identity()
    bow({ b }, frame / 20)
    const open = b[face.slot + 1].determinant()
    if (frame === 0) rest = down(iris)
    if (frame % 260 === 33) irisDrop = Math.max(irisDrop, rest - down(iris))
    if (frame % 260 === 88) eyelidTravel = Math.max(eyelidTravel, 1 - open)
    for (const { vertex, first, second, w } of clasp) {
      skinned.copy(vertex).applyMatrix4(b[first]).lerp(alternate.copy(vertex).applyMatrix4(b[second]), w)
      assert(skinned.distanceToSquared(vertex) < 1e-12, 'the clasp must not slide')
    }
  }
  assert(irisDrop > 0.035 && eyelidTravel > 0.7, 'the gaze drops before the lids settle')

  seat(f, 0, scale, true)
  // Both bent shins and both feet touch the bank in the shared tableau.
  const support = Array(4).fill(Infinity)
  for (const g of f.shapes.slice(0, skinParts)) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i)
      if (point.y > 56 || point.x + f.ox < 295) continue
      const x = X(f.u) + point.x * scale,
        z = Z(f.v) + point.z * scale
      const gap = base(f.u, f.v) + point.y * scale - terrainY(ground, x, z)
      const region = 2 * Number(point.x + f.ox >= 333) + Number(point.z > -4)
      support[region] = Math.min(support[region], gap)
    }
  }
  assert(
    support.every((gap) => gap > -0.004 && gap < 0.005),
    `support gaps: ${support}`
  )
  console.log(cpu ? 'lite' : 'full', '521 frames, fixed clasp, lowered eyes, and four supports')
}
