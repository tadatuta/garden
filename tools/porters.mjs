import assert from 'node:assert/strict'
import { Mesh, MeshBasicMaterial, DoubleSide, Vector3, Raycaster } from 'three'
import { createScene } from './lib/scene.js'
import { surface, partition, assertClear } from './lib/contacts.mjs'
import { terrainY } from '../src/world/grove.js'

const cpu = !process.argv.includes('--full')
const w = createScene('spiral', { cpu })
const shell = w.scene.getObjectByName('Раковина на плечах')
const geometry = surface(shell)
const strikes = partition(geometry)
geometry.skin()
const cover = new Mesh(shell.geometry, new MeshBasicMaterial({ side: DoubleSide }))
cover.matrixWorld.copy(shell.matrixWorld)
const ray = new Raycaster(new Vector3(), new Vector3(0, 1, 0), 0, 0.008)
const people = w.cast.filter((a) => a.carrier && a.pose === 'bend')
assert.equal(people.length, 8)
const hands = people.map((a) => {
  const mesh = surface(a.o, a.b)
  const side = a.v > 460 ? -1 : 1
  const arm = a.body.arms.find((v) => v.d === side)
  return { a, arm, mesh, hit: partition(mesh), grip: new Vector3() }
})
const phases = [0, 1.35, 2.4, 3.3, 4.5, 7.4, 13.28]
for (const t of phases) {
  w.pose(t)
  if (t === 1.35) {
    const lead = people.find((a) => a.u === 1206 && a.v === 455.7)
    assert(lead.fixation > 0.04, 'The leading porter missed the kick')
  }
  for (const [i, { a, arm, mesh, grip }] of hands.entries()) {
    mesh.skin()
    assertClear(strikes(mesh), t)
    for (let j = 0; j < i; j++) assertClear(hands[j].hit(mesh), t)
    const { id, wrist } = arm
    const joint = (k) => new Vector3(...wrist).applyMatrix4(a.b[k])
    const hand = joint(id + 2)
    assert(joint(id + 1).distanceTo(hand) < 0.001, 'wrist out of reach')
    if (!t) grip.copy(hand)
    assert(grip.distanceTo(hand) < 0.00001, 'sliding grip')
    const feet = [Infinity, Infinity]
    let contact = false
    for (const [k, p] of mesh.points.entries()) {
      const bone = a.o.geometry.attributes.joints.getX(k)
      if (bone === 21 || bone === 24) {
        const j = bone === 21 ? 0 : 1
        feet[j] = Math.min(feet[j], p.y - terrainY(w.ground, p.x, p.z))
      }
      if (!t && !contact && bone === id + 2) {
        ray.ray.origin.copy(p)
        contact = ray.intersectObject(cover, false).length > 0
      }
    }
    if (!t) assert(contact, 'unsupported palm ' + a.key)
    assert(
      feet.every((y) => y >= 0 && y < 0.004),
      'unseated foot ' + a.key
    )
  }
}
console.log(
  cpu ? 'lite' : 'full',
  'eight grips, sixteen grounded soles and no contact through the spiral in',
  phases.length,
  'poses'
)
