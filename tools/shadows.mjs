import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { perform } from '../src/world/rig.js'
import { voices, locate } from '../src/acoustics.js'
import { tableCast } from './table-cast.mjs'
import { partition } from './mesh-contact.mjs'

const { cpu, w, skin, root, frame } = tableCast()
// The plank under each pair of feet is hidden in the painted crowd.
// Local bounds are measured inside the rounded edges.
const boards = [
  [176, 178, 12.6, -0.525, -3.156, -2.046, 0.605, 1.625],
  [180, 174, 14.6, -0.372, 0.817, 1.762, -0.657, 0.543],
  [183, 181, 6.36, -0.256, -3.274, -2.334, -0.657, 0.543],
  [184, 181, 5.54, -0.26, -2.313, -1.445, -0.657, 0.543],
]
const group = boards.map(([id]) => w.cast.find((a) => a.id === id))
const eye = root.localToWorld(new Vector3(-3.8, 1.15, 3.24))
function pose(t) {
  for (const f of w.animate) f(t, eye)
  perform(w, t, eye)
  w.throwDie(t)
  w.scene.updateMatrixWorld()
}
pose(0)
const cues = voices(w)
function parts(object) {
  const out = []
  object.traverse((o) => {
    if (o.isMesh) out.push(skin(o))
  })
  return out
}
const people = group.map((a) => parts(a.o))
const scenery = [
  ...parts(root),
  skin(w.scene.getObjectByName('Опрокинутый стол')),
  ...w.cast.filter((a) => [174, 175, 178, 181, 182, 185].includes(a.id)).flatMap((a) => parts(a.o)),
]
const mouths = group.map((a, i) => {
  const [, aim, at] = boards[i]
  assert.equal(a.focusTarget.id, aim)
  const s = cues.find((s) => s.actor === a)
  assert.deepEqual(s.cue, [21, at])
  assert.equal(s.bone, a.b[a.body.face.slot])
  return s
})
assert.equal(new Set(mouths.map((s) => s.pitch)).size, 4)
const layers = group.map((a, i) => {
  const g = a.o.geometry
  return [(n) => n <= 2, (n) => n >= 3 && n <= 12, (n) => [14, 15, 17, 18].includes(n)].map((include) => {
    const tris = people[i][0].tris.filter((_, k) =>
      include(g.attributes.joints.getX(g.index.getX(k * 3)))
    )
    assert(tris.length)
    const part = { tris }
    part.test = partition(part)
    return part
  })
})
const v = new Vector3(),
  sound = new Vector3()
let checks = 0
function clear(p, q, t) {
  checks++
  const hit = p.test(q)
  if (hit) assert.fail([t, hit.a, hit.b, hit.point.applyMatrix4(frame).toArray()].join(' '))
}
const times = [
  0, 0.96, 1.43, 2.27, 3.2, 4.1, 4.84, 5.21, 5.54, 5.7, 5.97, 6.041, 6.24, 6.36, 6.62, 7.14, 7.8, 8.56,
  9.21, 10.82, 11.86, 12.36, 12.6, 12.69, 13.04, 13.54, 14.16, 14.6, 14.9, 15.38, 15.89, 16.21, 16.79,
  17.8, 18.9, 19.74, 20.6, 21,
]
const all = [...people.flat(), ...scenery]
for (const t of times) {
  pose(t)
  for (const mesh of all) mesh.skin()
  for (const [i, meshes] of people.entries()) {
    const [id, , , y, minX, maxX, minZ, maxZ] = boards[i]
    const [chest, head, arms] = layers[i]
    clear(arms, head, t)
    clear(arms, chest, t)
    let low = 1
    for (const p of meshes[0].points) {
      v.copy(p).applyMatrix4(frame)
      low = Math.min(v.y - y, low)
      if (v.y - y < 0.018)
        assert(
          v.x > minX && v.x < maxX && v.z > minZ && v.z < maxZ,
          id + ' foot off board ' + v.toArray()
        )
    }
    assert(low >= 0 && low < 0.005, id + ' foot height ' + low)
    for (const a of meshes) for (const b of [...scenery, ...people.slice(0, i).flat()]) clear(a, b, t)
    const voice = mouths[i],
      { h, frame: local } = group[i].body.face
    v.set(0, -0.49, 0.73)
      .multiplyScalar(h)
      .applyMatrix4(local)
      .applyMatrix4(voice.bone)
      .applyMatrix4(group[i].o.matrixWorld)
    assert(locate(voice, sound).distanceTo(v) < 1e-5)
  }
}
console.log({ cpu, poses: times.length, checks })
