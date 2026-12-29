import { surface, partition, assertClear, failPose } from './lib/contacts.mjs'
import { gap } from './mesh-contact.mjs'
import { terrain as makeTerrain } from './lib/terrain.mjs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { terrainY } from '../src/world/grove.js'
import { groundAnimals } from '../src/world/footing.js'
import { closeUps, X, Z } from '../src/world/map.js'
import { ridge } from '../src/world/ridge.js'
import { placeAnimal } from '../src/world/fauna.js'
import { herd } from '../src/world/pasture.js'
import { voices } from '../src/acoustics.js'
for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    paints: [],
    animate: [],
    block() {},
    blocks: [],
    cast: [],
    ground: makeTerrain(),
  }
  // Looking across the fold, the ground hides the hooves but leaves
  // the backs above the grass. Measure the sightline at each animal's
  // centre independently of its rig and the colour of the ground.
  const camera = closeUps.animals.ridge
  for (const [u, v, min, max] of [
    [307, 253, 0.15, 0.43],
    [318, 246, 0.28, 0.6],
    [339, 238, 0.31, 0.59],
  ]) {
    const x = X(u),
      z = Z(v)
    const ground = terrainY(w.ground, x, z)
    let hidden = 0
    for (let j = 1; j < 200; j++) {
      const t = j / 200
      const y = terrainY(w.ground, camera.x + (x - camera.x) * t, camera.z + (z - camera.z) * t)
      hidden = Math.max(hidden, (y - camera.y * (1 - t)) / t - ground)
    }
    assert(hidden > min && hidden < max, 'ridge sightline ' + u + ' at ' + hidden)
  }
  ridge(w)
  groundAnimals(w)
  assert.equal(w.additionalActors, 6)
  const eye = new T.Vector3(),
    p = eye.clone(),
    q = eye.clone()
  const sounds = voices(w)
  const doe = w.scene.getObjectByName('Светлое брюхо за гребнем')
  const head = doe.getObjectByName('Опущенная голова лани')
  const prey = w.scene.getObjectByName('Добыча на склоне')
  w.scene.updateMatrixWorld()
  const hoof = [Infinity, Infinity, Infinity, Infinity]
  const leg = doe.geometry.attributes.position
  for (let i = 0; i < leg.count; i++) {
    p.fromBufferAttribute(leg, i)
    const k = (p.x < 0 ? 2 : 0) + (p.z < 0 ? 1 : 0)
    p.applyMatrix4(doe.matrixWorld)
    hoof[k] = Math.min(hoof[k], p.y - terrainY(w.ground, p.x, p.z))
  }
  assert(
    hoof.every((d) => Math.abs(d) < 0.002),
    'grazing doe hooves ' + hoof
  )
  let cues = 0
  w.cue = (sound, source) => {
    if (source === head && sound === 'bristle') cues++
  }
  for (const t of [0, 3.8, 3.86, 3.86, 3.86, 1.5, 4.01]) {
    for (const animate of w.animate) animate(t)
  }
  assert.equal(cues, 1, 'pause or seek replayed a rustle')
  const grazing = surface(head)
  const flank = surface(prey)
  const hit = partition(flank)
  flank.skin()
  let lowest = Infinity
  for (const point of flank.points)
    lowest = Math.min(lowest, point.y - terrainY(w.ground, point.x, point.z))
  assert(Math.abs(lowest) < 0.006, 'quarry ' + lowest)
  for (let i = 0; i <= 140; i++) {
    const t = i / 10
    for (const animate of w.animate) animate(t)
    head.updateWorldMatrix(true, false)
    grazing.skin()
    for (const point of grazing.points)
      if (point.y < terrainY(w.ground, point.x, point.z))
        failPose('Muzzle below ground', t, [head.name], point)
  }
  for (const a of w.cast) {
    assert.equal(sounds.find((s) => s.actor === a).bone, a.b[4])
    const { position: v, joints: j } = a.o.geometry.attributes
    const points = []
    for (let i = 0; i < v.count; i++)
      if (a.beast.kind === 'cat' || v.getY(i) < 0.45 || i % 37 === 0) points.push(i)
    let lowest = Infinity
    const hunter = a.beast.kind === 'cat' && surface(a.o, a.b)
    if (hunter) partition(hunter)
    for (let step = 0; step <= 280; step++) {
      a.update(a, step / 10, eye)
      if (hunter) {
        hunter.skin()
        assertClear(hit(hunter), step / 10)
        if (step === 0) {
          const clearance = Math.min(gap(hunter, 4, flank), gap(hunter, 5, flank))
          assert(clearance < 0.024, 'muzzle / flank ' + clearance)
        }
      }
      let contact = Infinity
      for (const i of points) {
        if (hunter) p.copy(hunter.points[i])
        else {
          p.fromBufferAttribute(v, i)
          q.copy(p).applyMatrix4(a.b[j.getY(i)])
          p.applyMatrix4(a.b[j.getX(i)])
            .lerp(q, j.getZ(i) / 255)
            .applyMatrix4(a.o.matrixWorld)
        }
        contact = Math.min(contact, p.y - terrainY(w.ground, p.x, p.z))
      }
      lowest = Math.min(lowest, contact)
      assert(contact < 0.024, a.o.name + ' floating ' + contact)
    }

    console.log(cpu ? 'lite' : 'full', a.o.name, lowest)
    assert(lowest > -0.04)
  }
  // Both upright figures balance on the hind feet. Only the neighbouring
  // antelope can measure a fore-to-hind clearance for its stride.
  for (const u of [318, 339, 274]) {
    const o = placeAnimal(w, ...herd.find(([x]) => x === u))
    groundAnimals(w)
    const feet = o.actor.beast.feet
    assert.equal(feet.length, u === 318 ? 4 : 2)
    for (const f of feet) {
      assert(f.sole.length > 0)
      if (u === 318) assert(Number.isFinite(f.room))
      else assert(f.hind && f.room == null)
    }
  }
}
