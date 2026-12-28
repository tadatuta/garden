// The left return of the blue rind has three levels of support.
// Check the final skinned mesh, including the other side of each fold.
import assert from 'node:assert/strict'
import * as T from 'three'
import { voices } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { blueCheek } from '../src/world/blueCheek.js'
import { blueClosed } from '../src/world/blueClosed.js'
import { blueCurls } from '../src/world/blueCurls.js'
import { blueFruit } from '../src/world/blueFruit.js'
import { bluePale } from '../src/world/bluePale.js'
import { blueHidden } from '../src/world/blueHidden.js'
import { blueLeftProfile } from '../src/world/blueLeftProfile.js'
import { blueHigh } from '../src/world/blueHigh.js'
import { bluePointer } from '../src/world/bluePointer.js'
import { blueRim } from '../src/world/blueRim.js'
import { height } from '../src/world/map.js'
import { person } from '../src/world/people.js'
import { perform } from '../src/world/rig.js'
import { surface, partition } from './mesh-contact.mjs'

function gap(figure, bone, skin) {
  const pts = new Set()
  for (const item of figure.tris)
    if (item.bone === bone) for (const p of [item.tri.a, item.tri.b, item.tri.c]) pts.add(p)
  const q = new T.Vector3()
  let min = Infinity
  function visit(node, p) {
    if (node.bounds.distanceToPoint(p) >= min) return
    if (node.items) {
      for (const { tri } of node.items) min = Math.min(min, tri.closestPointToPoint(p, q).distanceTo(p))
    } else {
      visit(node.lo, p)
      visit(node.hi, p)
    }
  }
  for (const point of pts) visit(skin.tree, point)
  return min
}

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    height,
    scene: new T.Scene(),
    animate: [],
    after: [],
    cast: Array(497),
    paints: [],
    r: randomSeed(7934),
    blocks: [],
    block(...args) {
      this.blocks.push(args)
    },
  }
  const skin = surface(blueFruit(w))
  const rind = partition(skin)
  function add(id, u, v, pose, k, build) {
    w.cast.length = id - 1
    const o = person(w, u, v, 1.99, 0, pose, k)
    build(w, o)
    const mesh = surface(o, o.actor.b)
    return { id, actor: o.actor, mesh, hits: partition(mesh) }
  }
  const figures = [
    add(498, 920, 846, 'lift', 0, blueRim),
    add(549, 857, 828, 'stand', 0, bluePale),
    add(550, 833, 810, 'bend', 1, blueHidden),
    add(552, 898, 794, 'open', 3, bluePointer),
    add(555, 883, 805, 'stand', 1, blueCurls),
    add(556, 943, 810, 'bend', 2, blueCheek),
    add(557, 901, 781, 'lift', 0, blueClosed),
    add(558, 898, 822, 'reach', 1, blueHigh),
    add(559, 950, 791, 'stand', 2, blueLeftProfile),
  ]
  w.cast = w.cast.filter(Boolean)
  w.scene.updateMatrixWorld()
  skin.skin()
  const sources = voices(w)
  for (const { actor, id } of figures) {
    if (id < 556 && id !== 550 && id !== 549) continue
    const { face } = actor.body
    const source = sources.find((s) => s.actor === actor)
    assert.deepEqual(source.cue, [face.breathPeriod, face.breathAt - 0.29])
    assert.equal(source.bone, actor.b[face.slot])
  }
  const cheek = figures.find(({ id }) => id === 556).mesh
  function part(bone) {
    const tris = cheek.tris.filter((t) => t.bone === bone)
    const piece = { tris, skin() {} }
    const hits = partition(piece)
    return { piece, hits }
  }
  const hand = part(18)
  const head = part(3)
  const eye = new T.Vector3(-6.1, 7.12, 34.4)
  for (let i = 0; i <= 48; i++) {
    const t = (i * 43) / 48
    perform(w, t, eye)
    w.scene.updateMatrixWorld()
    for (const [index, { id, mesh, hits }] of figures.entries()) {
      mesh.skin()
      if (id < 556 && id !== 550 && id !== 549) continue
      let hit = rind(mesh)
      for (let j = 0; j < index && !hit; j++) hit = hits(figures[j].mesh)
      if (hit) assert.fail(hit.a + ' and ' + hit.b + ' at ' + t + ' ' + hit.point.toArray())
      if (id === 556) {
        head.piece.skin()
        hand.piece.skin()
        assert(!head.hits(hand.piece), 'Fingers crossed the cheek at ' + t)
        // Both the temple and the hand follow the same head joint.
        if (!i) {
          const distance = gap(hand.piece, 18, head.piece)
          assert(distance < 0.01, 'Hand left the cheek by ' + distance)
        }
        const clearance = gap(mesh, 16, skin)
        assert(clearance < 0.021, 'Elbow left the curled tip by ' + clearance)
      }
      if (!i) {
        for (const bone of id === 559 || id === 549 ? [1] : id === 557 ? [1, 21, 24] : [20, 21, 23, 24]) {
          const clearance = gap(mesh, bone, skin)
          assert(clearance < 0.012, id + ' unsupported at ' + bone + ' by ' + clearance)
        }
      }
    }
  }
  console.log(cpu ? 'lite' : 'full', 'left return, knees, soles and seat over 43 seconds')
}
