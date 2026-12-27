import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { citrine } from '../src/world/garden.js'
import amber from '../src/world/scenes/amber.js'
import { arrange } from '../src/world/arrangement.js'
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
  const tests = meshes.map((m) => partition(m))
  meshes[0].skin()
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
    for (let i = 1; i < meshes.length; i++) {
      const a = w.cast[i - 1],
        m = meshes[i]
      m.skin()
      const floor = a.v === 764 ? 6.32 : a.v === 772 ? 0.64 : null
      if (floor !== null) {
        const gap = m.box.min.y - root.y - floor
        assert(gap >= 0 && gap < 0.014, a.id + ' floor ' + gap)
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
  console.log(cpu ? 'lite' : 'full', 'two open windows, five supports, ten people over 46s')
}
