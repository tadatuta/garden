// Check continuity of the joined skins independently of the camera.
// Internal shared edges must have two opposite windings. Only the
// boundaries tucked under a head, hands or hooves may be open.
import * as T from 'three'
import assert from 'node:assert/strict'
import { person } from '../src/world/people.js'
import { sitter } from '../src/world/sitters.js'
import { Study, Model } from '../src/world/art.js'
import { animal } from '../src/world/animal.js'
import { detail } from '../src/forms.js'
function surface(mesh, open) {
  const {
    index,
    attributes: { position, joints },
  } = mesh.geometry
  // The connected trunk comes first, before the separate facial details.
  const native = mesh.geometry.sitter?.nativeSkin
  const forged = mesh.geometry.userData.humanforge
  const ids = native ? index.array.subarray(0, 3 * native.triangles) : index.array
  const edges = new Map(),
    vertexCount = position.count
  const graph = new Map()
  function connect(a, b) {
    if (!graph.has(a)) graph.set(a, new Set())
    graph.get(a).add(b)
  }
  // Stop at the first vertex beyond the subdivision cage. The originals
  // appear in the first segment and the edge vertices follow them.
  let high = 0
  for (let i = 0; i < ids.length; i += 3) {
    const a = ids[i],
      b = ids[i + 1],
      c = ids[i + 2]
    if (!native && !forged && i > 3 && Math.min(a, b, c) > high) break
    high = Math.max(high, a, b, c)
    for (let j = 0; j < 3; j++) {
      const p = ids[i + j],
        q = ids[i + ((j + 1) % 3)]
      const k = vertexCount * Math.min(p, q) + Math.max(p, q)
      if (edges.has(k)) {
        assert.equal(edges.get(k), q, mesh.name + ' winding')
        edges.set(k, -1)
      } else edges.set(k, p)
      connect(p, q)
      connect(q, p)
    }
  }
  const pending = [graph.keys().next().value],
    seen = new Set(pending)
  while (pending.length)
    for (const next of graph.get(pending.pop())) {
      if (!seen.has(next)) {
        pending.push(next)
        seen.add(next)
      }
    }
  assert.equal(seen.size, graph.size, mesh.name + ' detached limb')
  // The avatar faces are not sorted by component. Check every triangle
  // and walk each boundary instead of stopping at the first new row.
  if (native || forged) assert.equal(graph.size, native?.vertices ?? vertexCount, mesh.name + ' vertices')
  const rims = new Map()
  for (const [edge, from] of edges) {
    if (from === -1) continue
    assert(!rims.has(from), mesh.name + ' branching seam')
    rims.set(from, Math.floor(edge / vertexCount) + (edge % vertexCount) - from)
  }
  const lengths = []
  while (rims.size) {
    const first = rims.keys().next().value
    let next = first,
      n = 0
    do {
      const v = next
      assert(rims.has(v), mesh.name + ' broken seam')
      next = rims.get(v)
      rims.delete(v)
      n++
    } while (next !== first)
    lengths.push(n)
  }
  assert.deepEqual(
    lengths.sort((a, b) => a - b),
    open,
    mesh.name + ' open edges'
  )
  // The HumanForge rest shape receives its joints during the individual
  // Adam and Eve passes. The cage and all crowd models arrive bound.
  if (!forged || joints) assert.ok(joints.array.every((n, i) => i % 3 === 2 || n < 32))
  for (const name of ['position', 'normal', 'color'])
    assert.ok(mesh.geometry.attributes[name].array.every(Number.isFinite), mesh.name + ' ' + name)
}
const cpu = !process.argv.includes('--full')
detail(cpu)
const w = { cpu, scene: new T.Scene(), paints: [], block() {} }
for (const [index, pose] of [
  'stand',
  'sit',
  'ride',
  'swim',
  'lift',
  'reach',
  'kneel',
  'bend',
  'open',
  'guard',
  'balance',
].entries()) {
  const o = person(w, 900, 590, 1, 0, pose, pose === 'balance' ? 3 : index % 6, 0)
  const body = o.geometry.sitter
  surface(o, body.family === 'HumanForge' ? [20, 20, 48] : body.feminine ? [20, 20, 56] : [26, 26, 44])
}
// Test the two supports separately. A seated figure can be floating
// on one side even with perfectly closed, consistently wound geometry.
for (let k = 0; k < 6; k++) {
  const o = person(w, 900, 590, 1, 0, 'sit', k, 0)
  const { position: p, joints } = o.geometry.attributes
  const seat = [Infinity, Infinity]
  for (let i = 0; i < p.count; i++) {
    if (![1, 19, 22].includes(joints.getX(i)) || p.getZ(i) > 0.08) continue
    const side = Number(p.getX(i) > 0)
    seat[side] = Math.min(seat[side], p.getY(i))
  }
  assert(
    seat.every((h) => h >= 0 && h < 0.002),
    'Seated supports ' + k + ': ' + seat
  )
}
// A lit plane cannot substitute for relief. Measure the two pectoral
// contours and each gluteal volume in the neutral sitter's own frame.
for (const k of [0, 2]) {
  const o = person(w, 900, 590, 1, 0, 'stand', k, 0)
  const { position: p, joints } = o.geometry.attributes
  const { hips, pelvis, theta, yaw, dip } = o.actor.body
  const sternum = [-Infinity, -Infinity, -Infinity]
  const glutes = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < p.count; i++) {
    if (![1, 2, 19, 22].includes(joints.getX(i))) continue
    const x = p.getX(i),
      y = p.getY(i) - pelvis,
      z = p.getZ(i)
    const h = y * Math.cos(theta) + z * Math.sin(theta)
    const t = Math.max(0, Math.min(1, h / (0.528 + dip * x)))
    const u = x - hips * (1 - 1.44 * t) - 0.007 * Math.sin(6.1 * t)
    const at = Math.abs(u) < 0.014 ? 1 : u < 0 ? 0 : 2
    const d =
      z * Math.cos(theta) - y * Math.sin(theta) + u * Math.sin(t * yaw) + 0.022 * Math.sin(5.31 * t)
    if (h > 0.346 && h < 0.43) sternum[at] = Math.max(sternum[at], d)
    if (h > -0.065 && h < 0.04) glutes[at] = Math.max(glutes[at], -d)
  }
  for (const section of [sternum, glutes]) {
    assert(section.every(Number.isFinite))
    assert(
      Math.min(section[0], section[2]) - section[1] > 0.023,
      'Anatomical relief ' + k + ': ' + section
    )
  }
}
for (const kind of ['horse', 'unicorn', 'ass', 'boar', 'dog', 'cat', 'stag', 'goat']) {
  const m = new Model(w, 900, 590, kind)
  animal(m, kind, 0x905333)
  surface(m.place(), [32, 32, 32, 32, 48, 48])
}
for (const classic of [true, false])
  for (const eve of [true, false]) {
    const study = new Study(w, 230, 830, eve ? 'Ева' : 'Адам', 232, 835)
    study.classic = classic
    sitter(study, eve, 0xe3c996)
    surface(
      { name: study.name, geometry: study.shapes[0] },
      classic ? [36, 36, 36, 36, 48] : [40, 40, 40, 40, 96]
    )
  }
console.log(
  'Connected skins, winding, seams and joint indices OK across 11 poses, two Creation figures and 8 animal types'
)
