// Check the folds at the hip and knee, including faces which no
// other character can approach. The crowd test uses joint envelopes
// and cannot see a fold turning back through its neighbouring triangles.
import * as T from 'three'
import { foldCheck } from './lib/folds.mjs'
import assert from 'node:assert/strict'
import { surfaceSampler } from '../src/world/sculpt.js'
import { detail } from '../src/forms.js'
import { person } from '../src/world/people.js'
import { perform } from '../src/world/rig.js'
const cpu = !process.argv.includes('--full')
detail(cpu)
const w = { cpu, scene: new T.Scene(), paints: [], block() {} }
const eye = new T.Vector3(0, 1.6, 2)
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
  const valid = (i) =>
    [1, 2, 19, 20, 22, 23].includes(j.getX(i)) &&
    (hipsOnly
      ? Math.abs(p.getY(i) - a.body.pelvis) < 0.186 && p.getZ(i) < 0.23
      : p.getY(i) > 0.17 && p.getY(i) < 1.305)
  const sample = foldCheck(g, valid)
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
    total += sample(f >= 0 ? a.b : null, pose + ' body ' + k + ' at sample ' + f)
  }
}
console.log(poses.join(', '), '6 profiles, bind and five poses each,', total, 'triangle samples')
