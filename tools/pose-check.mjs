import assert from 'node:assert/strict'
import { closeUps } from '../src/world/map.js'
import { checkStudy } from './lib/study.mjs'
import { physicalChecks, seatedBank, checkSpectators } from './lib/motion-check.mjs'
import { limbContacts } from './lib/limbs.js'
// Exercise actual camera, animation, skin and geometry at sparse times. This
// process owns exactly one workshop so GPU-independent checks stay bounded.
import { createScene } from './lib/scene.js'
import { voices } from '../src/acoustics.js'
import { failPose } from './lib/contacts.mjs'

const key = process.argv[2]
const cpu = !process.argv.includes('--full')
const w = createScene(key, { cpu })
physicalChecks(w, key)
// An aerial portrait also has to work immediately after toggling flight.
// A different roof footprint in lite can block the landing cylinder.
if (key === 'fire') {
  for (const view of ['skyline', 'beam', 'ladder', 'incline', 'spar']) {
    const { x, z } = closeUps.fire[view]
    for (const [bx, bz, r] of w.blocks) {
      const gap = Math.hypot(x - bx, z - bz) - r
      assert(gap > 0.34, 'fire-' + view + ' landing clearance ' + gap)
    }
  }
}
for (const actor of w.cast) if (actor.study) checkStudy(actor)
if (key === 'circle' || key === 'blue') checkSpectators(w)
const bank = key === 'blue' ? seatedBank(w) : null
const seen = new Map()
const stamps = [0, 0.35, 1.2, 2.6, 4.1, 6.7, 9.2, 13.8, 19, 25.45, 32]
let meshes = 0
for (const t of stamps) {
  w.pose(t)
  bank?.(t)
  limbContacts(
    w.cast.filter((a) => a.body?.arms),
    (actor, other, part, depth, point) => {
      failPose(
        part + ' overlap ' + Math.round(depth * 1000) + ' mm',
        t,
        [actor.key, other.key ?? other.id],
        point
      )
    }
  )
  meshes = 0
  w.scene.traverseVisible((o) => {
    const finite = (v) => Number.isFinite(v)
    if (!o.matrixWorld.elements.every(finite)) failPose('Invalid world matrix', t, [o.name || o.type])
    if (!o.isMesh) return
    meshes++
    const p = o.geometry.attributes.position
    if (!p) failPose('Missing vertex positions', t, [o.name])
    // Shared geometry and unchanged attributes need just one scan.
    for (const a of [p, o.geometry.index, o.instanceMatrix]) {
      if (!a || seen.get(a) === a.version) continue
      seen.set(a, a.version)
      if (a === o.geometry.index) {
        for (let i = 0; i < a.count; i++) {
          if (a.array[i] >= p.count) failPose('Index outside mesh at ' + i, t, [o.name])
        }
      } else {
        for (let i = 0; i < a.array.length; i++)
          if (!finite(a.array[i])) failPose('Non-finite geometry at ' + i, t, [o.name])
      }
    }
  })
  if (!meshes) failPose('No visible meshes', t, [key])
  for (const actor of w.cast) {
    if (actor?.b?.some((matrix) => !matrix.elements.every(Number.isFinite)))
      failPose('Invalid bone matrix', t, [actor.o.name], actor.o.position)
  }
}
console.log(
  key,
  cpu ? 'lite' : 'full',
  stamps.length,
  'poses,',
  meshes,
  'meshes,',
  w.cast.length,
  'actors',
  voices(w).length,
  'sources'
)
w.dispose()
