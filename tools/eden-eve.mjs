import { foldCheck } from './lib/folds.mjs'
import { terrain as makeTerrain } from './lib/terrain.mjs'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { detail } from '../src/forms.js'
import { Study } from '../src/world/art.js'
import { eve } from '../src/world/eve.js'
import { terrainY } from '../src/world/grove.js'
import { X, Z, base, meetingScale, meetingU } from '../src/world/map.js'
import { portrait } from '../src/world/portrait.js'
import { palette } from '../src/world/rig.js'
import { seat } from '../src/world/seat.js'
import { sitter } from '../src/world/sitters.js'

const ground = makeTerrain()

const scale = meetingScale
for (const cpu of [true, false]) {
  detail(cpu)
  const f = new Study({ cpu, ground }, meetingU, 830, 'Ева', 232, 835)
  sitter(f, true, 0xf0d7b5)
  const faceStart = f.shapes.length
  portrait(f, f.p(315, 689, 3 + 10.81 * 0.13), 2, [0.227, -0.71, -0.084], {
    size: 13.38,
    skin: 0xf0d7b5,
    wig: 0x987232,
    length: 74 / 13.38 - 0.16,
    hero: true,
    eden: true,
    sitter: true,
  })
  const portraitMesh = f.shapes[faceStart]
  const [face] = f.faces
  const bow = eve(f, 0, face)
  const skinParts = f.shapes.indexOf(portraitMesh)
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
    }
  }
  // The toes are welded to the ankle, so select the original distal
  // toe vertices explicitly. Include all five toes on both feet.
  const foot = f.shapes[0]
  for (const [side, ids] of foot.userData.somaBody.toes.entries()) {
    assert(ids.length > 50)
    for (const i of ids) toes[side].expandByPoint(point.fromBufferAttribute(foot.attributes.position, i))
  }
  assert(clasp.length > 50, 'the carpus and adjacent forearm are sampled')
  assert(!toes.some((box) => box.isEmpty()))
  assert(toes[0].min.y - toes[1].min.y > 4, 'the near toes extend lower')
  assert(toes[0].max.x < toes[1].min.x, 'the far toes fold inward clear of the near toes')

  let eyelidTravel = 0,
    irisDrop = 0,
    restAperture = 0,
    replyAperture = 0,
    rest
  const skinned = new Vector3(),
    alternate = new Vector3()
  for (let frame = 0; frame <= 520; frame++) {
    b[face.slot].identity()
    bow({ b }, frame / 20)
    const open = b[face.slot + 1].determinant()
    if (frame === 0) {
      rest = down(iris)
      restAperture = open
    }
    if (frame % 260 === 33) irisDrop = Math.max(irisDrop, rest - down(iris))
    if (frame % 260 === 88) eyelidTravel = Math.max(eyelidTravel, 1 - open)
    if (frame % 260 === 148) replyAperture = Math.max(replyAperture, open)
    for (const { vertex, first, second, w } of clasp) {
      skinned.copy(vertex).applyMatrix4(b[first]).lerp(alternate.copy(vertex).applyMatrix4(b[second]), w)
      assert(skinned.distanceToSquared(vertex) < 1e-12, 'the clasp must not slide')
    }
  }
  assert(irisDrop > 0.035 && eyelidTravel > 0.9, 'the gaze drops before the lids settle')
  assert(restAperture < 0.4 && replyAperture - restAperture > 0.2, 'the lids lift briefly towards Adam')

  seat(f, 0, scale, true)

  // A small triangle under the shoulder can pierce the rib cage
  // without moving the wrist or any of the ground supports.
  const body = f.shapes[0]
  const sample = foldCheck(body, (i) => {
    const height = body.attributes.position.getY(i)
    return height > 50 && height < 130
  })
  for (const time of [0, 2.21, 4.12, 5.84, 7.29, 10.26, 12.99]) {
    const bones = palette(35)
    bow({ b: bones }, time)
    sample(bones, 'Eve at ' + time + ' s')
  }
  // Both bent shins and both feet touch the bank in the shared tableau.
  const support = Array(4).fill(Infinity)
  const shins = [Array(2).fill(-Infinity), Array(2).fill(-Infinity)]
  for (const g of f.shapes.slice(0, skinParts)) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i)
      if (point.y > 56 || point.x + f.ox < 295) continue
      const x = X(f.u) + point.x * scale,
        z = Z(f.v) + point.z * scale
      const gap = base(f.u, f.v) + point.y * scale - terrainY(ground, x, z)
      const side = Number(point.z > -4)
      const region = 2 * Number(point.x + f.ox >= 333) + side
      support[region] = Math.min(support[region], gap)
      if (g !== f.shapes[0]) continue
      for (const [j, x] of [329, 338].entries()) {
        if (Math.abs(point.x + f.ox - x) < 1.6) shins[side][j] = Math.max(shins[side][j], point.y)
      }
    }
  }
  assert(
    support.every((gap) => gap > -0.004 && gap < 0.005),
    `support gaps: ${support}`
  )
  assert(
    shins.every(([calf, ankle]) => ankle < calf + 0.8),
    'both shins descend into the feet'
  )
  console.log(cpu ? 'lite' : 'full', '521 frames, fixed clasp, lowered eyes, and four supports')
}
