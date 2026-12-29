import { terrain as makeTerrain } from './lib/terrain.mjs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { citrine } from '../src/world/garden.js'
import amber from '../src/world/scenes/amber.js'
import { arrange } from '../src/world/arrangement.js'
import { terrainY } from '../src/world/grove.js'
import { height } from '../src/world/map.js'
import { perform } from '../src/world/rig.js'
import { conversations } from '../src/world/acting.js'
import { surface, partition } from './mesh-contact.mjs'

for (const cpu of [true, false]) {
  detail(cpu)
  // Keep the original IDs. They seed individual head and arm movements.
  const w = {
    cpu,
    height,
    scene: new T.Scene(),
    animate: [],
    after: [],
    cast: Array(449).fill(null),
    paints: [],
    r: randomSeed(7934),
    blocks: [],
    block(...a) {
      this.blocks.push(a)
    },
  }
  w.ground = makeTerrain()
  citrine(w)
  w.cast = w.cast.slice(449)
  amber(w)
  arrange(w)
  w.scene.updateMatrixWorld()
  conversations(w)
  const house = w.scene.getObjectByName('Янтарный дом')
  const bead = w.scene.getObjectByName('Чёрная капля на золотой петле')
  const root = house.position
  const eye = root.clone().add(new T.Vector3(0, 3, 5))
  const meshes = [surface(house), ...w.cast.map((a) => surface(a.o, a.b))]
  const ornament = surface(w.scene.getObjectByName('Полумесяц и золотые усики янтарного дома'))
  const gifts = [
    ['Рыба над плечом', 454, [18, 26]],
    ['Красный цветок у янтарного дома', 459, [15, 25]],
  ].map(([name, owner, bones]) => {
    const object = w.scene.getObjectByName(name)
    const mesh = surface(object)
    partition(mesh)
    return { name, owner, bones, mesh, object }
  })
  const tests = meshes.map((m) => partition(m))
  // The outer wrist used to pass through the thigh as the knees straightened.
  // Reuse the listener's deformed triangles for the two smaller bounding trees.
  const listener = meshes[w.cast.findIndex((a) => a.id === 457) + 1]
  const [arm, legs] = [
    [16, 17, 18, 26],
    [19, 20, 21, 22, 23, 24],
  ].map((bones) => ({
    skin() {},
    tris: listener.tris.filter(({ bone }) => bones.includes(bone)),
  }))
  const touch = partition(arm)
  partition(legs)
  partition(ornament)
  ornament.skin()
  meshes[0].skin()
  // Include the separately drawn crescent. It used to cut across the
  // upper window in front of the faces instead of following the lintel.
  assert(ornament.points.every((p) => p.y - root.y < 6.38 || p.z - root.z < 1.8 || p.x - root.x > 1.7))
  const point = new T.Vector3()
  const rim = meshes[0].tris.filter(
    ({ tri }) =>
      tri.a.y - root.y > 6 &&
      tri.a.y - root.y < 6.6 &&
      tri.a.z - root.z > 2.3 &&
      Math.abs(tri.a.x - root.x) < 0.65
  )
  const probe = new T.Mesh(house.geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }))
  // From the front the first triangle should be the far wall.
  for (const [x, y] of [
    [-1, 3.2],
    [0.1, 7.45],
  ]) {
    const ray = new T.Raycaster(new T.Vector3(x, y, 4), new T.Vector3(0, 0, -1))
    assert(ray.intersectObject(probe)[0]?.point.z < -2)
  }
  const swings = []
  const period = bead.userData.foley.cue[0] * 2
  for (let k = 0; k <= 480; k++) {
    const t = (k * period) / 240
    for (const fn of w.animate) fn(t, eye)
    if (k < 240) swings.push(bead.rotation.z)
    else assert(Math.abs(swings[k % 240] - bead.rotation.z) < 1e-10)
    w.scene.updateMatrixWorld()
    perform(w, t, eye)
    if (k % 12) continue
    for (const { mesh } of gifts) mesh.skin()
    for (let i = 1; i < meshes.length; i++) {
      const a = w.cast[i - 1],
        m = meshes[i]
      m.skin()
      for (const { mesh, name, owner, bones, object } of gifts) {
        assert(!tests[i](mesh), name + ' intersects ' + a.id + ' at ' + t)
        if (a.id !== owner) continue
        const { joints } = a.o.geometry.attributes
        let high = -Infinity
        for (const [j, p] of m.points.entries())
          if (bones.includes(joints.getX(j))) high = Math.max(high, p.y)
        // The stem now continues below the fingers. Its grip is 10 mm
        // below the branch point, while the fish rests on its belly.
        const support = owner === 459 ? object.position.y - 0.01 : mesh.box.min.y
        assert(Math.abs(support - high - 0.003) < 0.0001, name + ' lost palm support at ' + t)
      }
      if (m === listener) {
        arm.skin()
        legs.skin()
        assert(!touch(legs), 'listener wrist at ' + t)
      }
      assert(!tests[i](ornament), a.id + ' intersects ornament at ' + t)
      if (a.id === 450 && !k) {
        let gap = Infinity
        const joints = a.o.geometry.attributes.joints
        for (const [j, p] of m.points.entries()) {
          if (joints.getX(j) !== 26 && joints.getX(j) !== 18) continue
          for (const { tri } of rim) gap = Math.min(gap, tri.closestPointToPoint(p, point).distanceTo(p))
        }
        assert(gap >= 0.001 && gap < 0.008, 'left hand to rim ' + gap)
      }
      const floor = a.v === 764 ? 6.32 : a.v === 772 ? 0.64 : null
      if (floor !== null) {
        const gap = m.box.min.y - root.y - floor
        assert(gap >= 0 && gap < 0.014, a.id + ' floor ' + gap)
      } else {
        const contacts = new Set()
        const joints = a.o.geometry.attributes.joints
        for (const [j, p] of m.points.entries()) {
          const clearance = p.y - terrainY(w.ground, p.x, p.z)
          if (clearance < 0) assert.fail(a.id + ' below the bank by ' + -clearance + ' at ' + t)
          if (clearance < 0.013) contacts.add(joints.getX(j))
        }
        for (const required of [21, 24]) assert(contacts.has(required), a.id + ' foot ' + required)
        if (a.id === 455 || a.id === 456) {
          assert(contacts.has(1), a.id + ' pelvis')
          assert(contacts.has(a.id === 456 ? 15 : 18), a.id + ' planted hand')
        }
        if (a.id === 459)
          assert(contacts.has(19) || contacts.has(20) || contacts.has(22) || contacts.has(23))
      }
      for (let j = 0; j < i; j++) {
        const hit = tests[i](meshes[j])
        if (hit)
          assert.fail(
            a.id +
              ' hits ' +
              (j ? w.cast[j - 1].id : 'wall') +
              ' at ' +
              t +
              ' ' +
              hit.point.sub(root).toArray()
          )
      }
    }
  }
  console.log(cpu ? 'lite' : 'full', 'two open windows, ten supports, ten people over 46s')
}
