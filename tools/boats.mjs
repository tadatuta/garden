// Standalone test of the actual hulls, split roots and seven moving
// passenger meshes. Does not build the rest of the world.
import assert from 'node:assert/strict'
import { Scene, Vector3, Raycaster, MeshBasicMaterial, DoubleSide } from 'three'
import { detail } from '../src/forms.js'
import { boats } from '../src/world/tavern/boats.js'
import { X, Z } from '../src/world/map.js'
import { surface, partition } from './mesh-contact.mjs'

for (const cpu of [true, false]) {
  detail(cpu)
  const paint = new MeshBasicMaterial({ side: DoubleSide })
  const tableau = { uniforms: { bones: {} } }
  const blocks = [],
    heard = []
  const w = {
    scene: new Scene(),
    cpu,
    paints: [paint, paint, paint],
    tableau,
    animate: [],
    block: (x, z, r) => blocks.push([x, z, r]),
    pitSound: (...args) => heard.push(args),
  }
  boats(w)
  w.scene.updateMatrixWorld()
  const surfaces = []
  const cast = []
  w.scene.traverse((o) => {
    if (!o.geometry) return
    const moving = o.material === tableau
    if (moving) o.onBeforeRender(null, null, null, null, tableau)
    const bones = moving ? tableau.uniforms.bones.value : null
    if (moving) cast.push({ o, bones })
    if (o.name.startsWith('Искры') || o.name.startsWith('Пламя')) return
    const mesh = surface(o, bones)
    const test = partition(mesh)
    surfaces.push({ moving, mesh, test, o })
  })
  assert.equal(cast.length, 7)
  assert.equal(blocks.length, 22)
  // Heights of the planked floors and of the near rim where the balancing
  // board projects from the right vessel.
  const down = new Vector3(0, -1, 0)
  const side = w.scene.getObjectByName('Лодка под белым стволом')
  const rim = new Raycaster(new Vector3(X(1631.596), 1, Z(517.51)), down).intersectObject(side, false)
  assert(Math.abs(rim[0].point.y - 0.782) < 0.006)
  for (const o of w.scene.children.filter((o) => o.name.startsWith('Лодка'))) {
    const cast = new Raycaster(new Vector3(o.position.x, 0.01, o.position.z), down)
    const deck = cast.intersectObject(o, false)[0]
    assert(Math.abs(deck.point.y + 0.0855) < 0.001)
  }
  for (let j = 0; j <= 23 * 20; j++) {
    for (const f of w.animate) f(j / 20)
    if (![0, 86, 166, 202, 264, 303, 334, 366, 460].includes(j)) continue
    for (const { moving, mesh } of surfaces) if (!j || moving) mesh.skin()
    for (const [i, left] of surfaces.entries())
      for (const right of surfaces.slice(i + 1)) {
        if (!(left.moving || right.moving)) continue
        const hit = left.test(right.mesh)
        if (hit)
          assert.fail(JSON.stringify([j / 20, hit.a, hit.b, right.o.worldToLocal(hit.point).toArray()]))
      }
  }
  assert.deepEqual(
    heard.map((a) => a[2]),
    ['rub', 'paddle', 'linen', 'wash', 'shortGasp', 'caughtBreath', 'sip']
  )
  for (const [x, z, , y] of heard) assert([x, y, z].every(Number.isFinite))
  w.motion = 'still'
  function snapshot(t) {
    for (const f of w.animate) f(t)
    return cast.flatMap(({ bones }) => bones.flatMap((m) => m.toArray()))
  }
  assert.deepEqual(snapshot(4.5), snapshot(18.8))
  console.log(cpu ? 'lite' : 'full', cast.length, 'figures', heard.length, 'cues, rim', rim[0].point.y)
  paint.dispose()
}
