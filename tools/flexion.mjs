// Check the folds at the hip and knee, including faces which no
// other character can approach. The crowd test uses joint envelopes
// and cannot see a fold turning back through its neighbouring triangles.
import * as T from 'three'
import assert from 'node:assert/strict'
import { surfaceSampler } from '../src/world/sculpt.js'
import { detail } from '../src/forms.js'
import { person } from '../src/world/people.js'
import { perform } from '../src/world/rig.js'
const cpu = !process.argv.includes('--full')
detail(cpu)
const w = { cpu, scene: new T.Scene(), paints: [], block() {} }
const eye = new T.Vector3(0, 1.6, 2)
const v = () => new T.Vector3()
const temp = v(),
  edge = new T.Ray(),
  hit = v()
function cut(p, q, a, b, c) {
  edge.origin.copy(p)
  edge.direction.subVectors(q, p)
  if (!edge.intersectTriangle(a, b, c, false, hit)) return false
  const t = hit.sub(p).dot(edge.direction) / edge.direction.lengthSq()
  return t > 0.0001 && t < 0.9999
}
function pierce(a, b, c, d, e, f) {
  return (
    cut(a, b, d, e, f) ||
    cut(b, c, d, e, f) ||
    cut(c, a, d, e, f) ||
    cut(d, e, a, b, c) ||
    cut(e, f, a, b, c) ||
    cut(f, d, a, b, c)
  )
}
let total = 0
const hipsOnly = process.argv.includes('--hips')
const poses = hipsOnly ? ['stand', 'balance', 'kneel', 'sit', 'ride'] : ['bend']
for (const pose of poses) for (let k = 0; k < 6; k++) check(pose, k)
function check(pose, k) {
  const o = person(w, 900, 590, 1, 0, pose, k, 0)
  const a = o.actor
  w.cast = [a]
  a.id = 23 + k
  a.phase = k * 1.87
  o.updateMatrixWorld()
  const g = o.geometry
  const { position: p, joints: j } = g.attributes
  const pts = new Map(),
    faces = []
  const valid = (i) =>
    [1, 2, 19, 20, 22, 23].includes(j.getX(i)) &&
    (hipsOnly
      ? Math.abs(p.getY(i) - a.body.pelvis) < 0.186 && p.getZ(i) < 0.23
      : p.getY(i) > 0.17 && p.getY(i) < 1.305)
  const at = (i) => {
    if (!pts.has(i)) pts.set(i, v())
    return pts.get(i)
  }
  const idx = g.index.array
  for (let i = 0; i < idx.length; i += 3) {
    const u = idx[i],
      v = idx[i + 1],
      r = idx[i + 2]
    if (valid(u) && valid(v) && valid(r))
      faces.push({ a: at(u), b: at(v), c: at(r), box: new T.Box3(), id: i })
  }
  // Profile in the camera plane at hip height. Both sides should
  // extend past the sacrum, then recede into the back of each thigh.
  if (!hipsOnly) {
    const profile = new T.BufferGeometry().setIndex(g.index)
    profile.setAttribute('position', p.clone())
    profile.scale(1, 1, -1)
    const height = surfaceSampler(profile, 0.62, 1.06)
    const hip = a.body.pelvis
    for (const x of [-0.083, 0.083]) {
      const peak = height(x, hip + 0.035, NaN)
      assert(peak > height(0, hip + 0.035, NaN) + 0.024, 'lost the centre crease')
      assert(peak > height(x, hip - 0.13, NaN) + 0.035, 'flat upper thigh')
      assert(peak > height(x, hip + 0.153, NaN) + 0.023, 'ridge at the lower back')
    }
  }
  for (const f of [-1, 0, 1, 2, 3, 4]) {
    if (f >= 0) perform(w, f * 1.351, eye)
    for (const [i, pt] of pts) {
      pt.fromBufferAttribute(p, i)
      if (f >= 0) {
        temp.copy(pt).applyMatrix4(a.b[j.getY(i)])
        pt.applyMatrix4(a.b[j.getX(i)]).lerp(temp, j.getZ(i) / 255)
      }
    }
    for (const { box, a, b, c } of faces)
      box.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c)
    faces.sort((a, b) => a.box.min.y - b.box.min.y)
    let count = 0
    let first
    for (let i = 0; i < faces.length; i++) {
      const { box, a, b, c } = faces[i]
      for (let l = i + 1; l < faces.length; l++) {
        const o = faces[l]
        if (o.box.min.y > box.max.y) break
        if (!box.intersectsBox(o.box)) continue
        if (
          a === o.a ||
          a === o.b ||
          a === o.c ||
          b === o.a ||
          b === o.b ||
          b === o.c ||
          c === o.a ||
          c === o.b ||
          c === o.c
        )
          continue
        if (pierce(a, b, c, o.a, o.b, o.c)) {
          first ??= [faces[i].id, o.id]
          count++
        }
      }
    }
    assert.equal(
      count,
      0,
      'Intersecting faces ' + first + ' in ' + pose + ' body ' + k + ' at sample ' + f
    )
    total += faces.length
  }
}
console.log(poses.join(', '), '6 profiles, bind and five poses each,', total, 'triangle samples')
