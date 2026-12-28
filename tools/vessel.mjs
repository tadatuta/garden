// The narrow end is held between two hands. The wider mouth of the
// vessel faces the next figure. Inspect the final poses after all grips.
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { blueDrinker, blueDrinkerPeriod } from '../src/world/blueDrinker.js'
import { blueFruit } from '../src/world/blueFruit.js'
import { blueCrowned } from '../src/world/blueCrowned.js'
import { blueRim } from '../src/world/blueRim.js'
import { blueVessel } from '../src/world/blueVessel.js'
import { height } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { person } from '../src/world/people.js'
import { perform } from '../src/world/rig.js'
import { surface, partition } from './mesh-contact.mjs'

// Verify contact against the sculpted triangles, including the underside of
// the return. Limit the search to faces near the contact, on either tier.
function patch(skin, x, y, z, radius) {
  const centre = new T.Vector3(x, y, z)
  const nearest = new T.Vector3()
  const faces = skin.tris.filter(
    ({ tri }) => tri.closestPointToPoint(centre, nearest).distanceTo(centre) < radius
  )
  return (mesh, bone, limit) => {
    let gap = Infinity
    const seen = new Set()
    for (const { tri, bone: id } of mesh.tris) {
      if (id !== bone) continue
      for (const v of [tri.a, tri.b, tri.c]) {
        if (seen.has(v) || v.distanceTo(centre) > radius) continue
        seen.add(v)
        for (const f of faces) gap = Math.min(gap, f.tri.closestPointToPoint(v, nearest).distanceTo(v))
      }
    }
    assert(gap < limit, 'Lost rind support at ' + bone + ' by ' + gap)
    return gap
  }
}

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    height,
    scene: new T.Scene(),
    animate: [],
    after: [],
    cast: Array(494),
    paints: [],
    r: randomSeed(7934),
    blocks: [],
    block(...args) {
      this.blocks.push(args)
    },
  }
  w.ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
  const p = w.ground.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
  const seated = person(w, 881, 846, 1.81, 0, 'lift', 0)
  const drink = blueDrinker(w, seated)
  const standing = person(w, 894, 846, 1.81, 0.319, 'lift', 1)
  blueVessel(w, standing, drink.grip)
  const skin = surface(blueFruit(w))
  const woman = person(w, 907, 846, 1.81, 0.638, 'lift', 2)
  blueCrowned(w, woman)
  const leaning = person(w, 920, 846, 1.81, 0.957, 'lift', 0)
  blueRim(w, leaning)
  w.cast = w.cast.filter(Boolean)
  w.scene.updateMatrixWorld()
  const side = surface(woman, woman.actor.b)
  const top = surface(leaning, leaning.actor.b)
  const rind = partition(skin)
  const beside = partition(side)
  const above = partition(top)
  skin.skin()
  const ledge = patch(skin, -6.48, 2.04, 34.9, 0.59)
  const lip = patch(skin, -5.18, 5.03, 36.35, 0.28)
  const flank = patch(skin, -5.8, 2.65, 35.05, 0.26)
  const first = surface(seated, seated.actor.b)
  const vessel = surface(drink.vessel)
  const check = partition(vessel)
  const second = surface(standing, standing.actor.b)
  const pair = partition(first)
  partition(second)
  const palm = second.tris.filter(({ bone }) => bone === 15)
  const nearest = new T.Vector3()
  let widest = 0
  const eye = new T.Vector3(-10, 2.44, 37)
  const nozzle = new T.Vector3()
  let closest = Infinity,
    furthest = 0
  for (let i = 0; i <= 110; i++) {
    const t = (i * blueDrinkerPeriod) / 48
    for (const f of w.animate) f(t, eye)
    w.scene.updateMatrixWorld()
    perform(w, t, eye)
    w.scene.updateMatrixWorld()
    const gap = drink.lip().distanceTo(drink.vessel.getWorldPosition(nozzle))
    closest = Math.min(closest, gap)
    furthest = Math.max(furthest, gap)
    if (i % 2) continue
    first.skin()
    vessel.skin()
    second.skin()
    top.skin()
    side.skin()
    const target = drink.grip(nozzle)
    let hand = Infinity
    for (const { tri } of palm)
      hand = Math.min(hand, tri.closestPointToPoint(target, nearest).distanceTo(target))
    widest = Math.max(widest, hand)
    assert(hand < 0.018, 'Palm left vessel by ' + hand)
    const hit =
      check(first) ??
      check(second) ??
      pair(second) ??
      rind(side) ??
      rind(top) ??
      beside(top) ??
      beside(second) ??
      above(second) ??
      beside(first) ??
      above(first)
    if (hit) assert.fail(hit.a + ' and ' + hit.b + ' overlap at ' + t + ' ' + hit.point.toArray())
    if (i % 12 === 0) {
      for (const bone of [21, 24]) ledge(top, bone, 0.005)
      lip(top, 18, 0.012)
      flank(side, 18, 0.03)
      for (const [mesh, bones] of [
        [first, [1, 21, 24]],
        [second, [21, 24]],
        [side, [21, 24]],
      ])
        for (const bone of bones) {
          let support = Infinity
          for (const { tri, bone: id } of mesh.tris)
            if (id === bone)
              for (const v of [tri.a, tri.b, tri.c])
                support = Math.min(support, v.y - terrainY(w.ground, v.x, v.z))
          assert(support >= 0 && support < 0.006, 'Lost support at ' + bone + ' by ' + support)
        }
    }
  }
  assert(
    closest > 0 && closest < 0.035 && furthest > closest + 0.025,
    'Spout range ' + closest + ' to ' + furthest
  )
  console.log(cpu ? 'lite' : 'full', { closest, furthest, widest })
}
