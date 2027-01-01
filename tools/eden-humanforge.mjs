import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { supportEve } from '../src/world/creator.js'
import assert from 'node:assert/strict'
import { detail } from '../src/forms.js'
import { Study } from '../src/world/art.js'
import { sitter } from '../src/world/sitters.js'
import { adam } from '../src/world/adam.js'
import { eve } from '../src/world/eve.js'
import { seat } from '../src/world/seat.js'
import { palette } from '../src/world/rig.js'
import { portrait } from '../src/world/portrait.js'
import { meetingScale, meetingU } from '../src/world/map.js'
import { terrain } from './lib/terrain.mjs'
import { foldCheck } from './lib/folds.mjs'

// The clasp is stationary. Inspect the posed, skinned surfaces before
// batching. The palm and the opposing thumb must both meet Eve's wrist.
function clasp(f, body, held) {
  const other = new Study(f.world, f.u, f.v, 'Благословение', f.ox, f.oy)
  supportEve(other)
  const grip = other.shapes.find((g) => g.userData.nativeHand)
  const { base, lengths } = grip.userData.nativeHand
  // The wrist turns out of the sleeve. A closed seam can still fold
  // back through the palm. Weld the coincident vertices before checking.
  const forearm = other.shapes[other.shapes.indexOf(grip) + 1]
  checkWrist(grip, forearm, 'Creator supporting wrist')
  const wrist = new Vector3(...f.p(272, 736, 22))
  const v = new Vector3(),
    q = new Vector3()
  const vertices = [],
    faces = []
  for (const g of [body, held, grip]) {
    const offset = vertices.length / 3
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) vertices.push(p.getX(i), p.getY(i), p.getZ(i))
    for (const j of g.index.array) faces.push(j + offset)
  }
  const joined = new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(vertices, 3))
    .setIndex(faces)
  foldCheck(joined, (i) => v.fromArray(vertices, i * 3).distanceToSquared(wrist) < 225)(
    null,
    'Eve and the Creator'
  )
  const distances = [Infinity, Infinity]
  for (const g of [body, held]) {
    const p = g.attributes.position
    for (let j = 0; j < p.count; j++) {
      v.fromBufferAttribute(p, j)
      if (v.distanceToSquared(wrist) > 49) continue
      for (let i = 0; i < base + lengths[0]; i++) {
        const k = Number(i >= base)
        distances[k] = Math.min(
          distances[k],
          q.fromBufferAttribute(grip.attributes.position, i).distanceToSquared(v)
        )
      }
    }
  }
  console.log('Palm and thumb clearance in study units', distances.map(Math.sqrt))
  assert(distances.every((d) => d < 0.45 ** 2))
}

const ground = terrain()
for (const cpu of [true, false]) {
  detail(cpu)
  for (const kneel of [false, true]) {
    const f = new Study({ cpu, ground }, meetingU, 830, 'Сотворение', 232, 835)
    sitter(f, kneel, 0xe3c996)
    const body = f.shapes[0]
    assert.equal(body.userData.somaBody.wrists.length, 2)
    const count = body.attributes.position.count
    portrait(
      f,
      kneel ? f.p(315, 689, 4.4053) : f.p(133, 723, 3.3442),
      kneel ? 2 : 1,
      kneel ? [0.191, -0.406, 0.125] : [-0.228, 1.393, 0.083],
      {
        size: kneel ? 13.38 : 12.1,
        skin: 0xeee1c6,
        wig: 0x866623,
        length: kneel ? 5.37 : 1.33,
        hero: true,
        eden: true,
        sitter: true,
      }
    )
    const animate = (kneel ? eve : adam)(f, 0, f.faces[0])
    seat(f, 0, meetingScale, kneel)
    {
      // The planted and resting hands have different rotations. Inspect
      // the actual welded webbing and nail caps before merging the study.
      const hands = f.shapes.filter((g) => g.userData.nativeHand?.lengths)
      assert.equal(hands.length, 2)
      for (const hand of hands) {
        const { side, lengths, rim } = hand.userData.nativeHand
        assert.equal(lengths.length, 5)
        if (kneel && side > 0) clasp(f, body, hand)
        if (!kneel && side < 0) restingFinger(body, hand)
        const loop = body.userData.somaBody.wrists[Number(side < 0)]
        assert.equal(loop.length, rim)
        const p = hand.attributes.position,
          q = body.attributes.position
        const remaining = new Set(loop)
        for (let i = 0; i < rim; i++) {
          const neighbor = loop.find(
            (j) => Math.hypot(p.getX(i) - q.getX(j), p.getY(i) - q.getY(j), p.getZ(i) - q.getZ(j)) < 1e-5
          )
          assert(remaining.delete(neighbor), 'Exposed hand rim ' + side + ' / ' + i)
        }
        foldCheck(hand, () => true)(null, (kneel ? 'Eve' : 'Adam') + ' hand ' + side)
      }
    }
    const check = foldCheck(body, (i) => i < count)
    const b = palette(35)
    for (const t of [0, 2.21, 4.12, 5.84, 7.29, 10.26, 12.99]) {
      animate({ b }, t)
      check(b, (kneel ? 'Eve' : 'Adam') + ' at ' + t)
    }
    console.log(cpu ? 'lite' : 'full', kneel ? 'Eve' : 'Adam', count, 'vertices, seven poses')
  }
}

// Weld the rim before testing, so only actual crossings are reported.
function checkWrist(grip, forearm, label) {
  const { rim } = grip.userData.nativeHand
  const points = [],
    indices = [],
    ids = new Map()
  const point = new Vector3()
  for (const part of [grip, forearm]) {
    const local = []
    const p = part.attributes.position
    for (let i = 0; i < p.count; i++) {
      const key = point.fromBufferAttribute(p, i).toArray().join('/')
      if (!ids.has(key)) {
        ids.set(key, points.length / 3)
        points.push(...point)
      }
      local.push(ids.get(key))
    }
    for (const i of part.index.array) indices.push(local[i])
  }
  assert.equal(ids.size, grip.attributes.position.count + forearm.attributes.position.count - rim)
  const support = new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(points, 3))
    .setIndex(indices)
  foldCheck(support, () => true)(null, label)
}

// The far hand is stationary while the chest rises. Measure its index
// finger against the thigh after fitting both surfaces to the slope.
function restingFinger(body, hand) {
  checkWrist(hand, body, 'Adam resting hand and thigh')
  const { base, lengths } = hand.userData.nativeHand
  const first = base + lengths[0]
  const p = body.attributes.position
  const q = hand.attributes.position
  const a = new Vector3(),
    b = new Vector3()
  let closest = Infinity
  for (let j = 0; j < p.count; j++) {
    a.fromBufferAttribute(p, j)
    if (a.z >= 0) continue
    for (let i = first; i < first + lengths[1]; i++)
      closest = Math.min(closest, a.distanceToSquared(b.fromBufferAttribute(q, i)))
  }
  console.log('Index finger to thigh in study units', Math.sqrt(closest))
  assert(closest < 0.35 ** 2, 'Finger hovering over thigh')
}
