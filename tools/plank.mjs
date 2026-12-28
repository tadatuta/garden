import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { partition, surface } from './mesh-contact.mjs'
import { X, views, closeUps } from '../src/world/map.js'
import { plank } from '../src/world/plank.js'
for (const cpu of [true, false]) {
  detail(cpu)
  const main = new T.MeshBasicMaterial({ side: T.DoubleSide })
  const blocks = [],
    audio = []
  const w = {
    cpu,
    scene: new T.Scene(),
    tableau: { uniforms: { bones: {} } },
    paints: [main, main, main],
    animate: [],
    block: (x, z, r) => blocks.push([x, z, r]),
    pitSound: (...args) => audio.push(args),
  }
  const board = plank(w)
  w.scene.updateMatrixWorld()
  const seats = board.children.filter((o) => o.material === w.tableau)
  assert.equal(seats.length, 2)
  for (const pos of [
    ...Object.values(views),
    ...Object.values(closeUps).flatMap((a) => Object.values(a)),
  ])
    for (const [x, z, r] of blocks) assert(Math.hypot(pos.x - x, pos.z - z) > r + 0.34, pos.name)
  const bodies = seats.map((o) => {
    o.onBeforeRender(null, null, null, null, w.tableau)
    const b = w.tableau.uniforms.bones.value,
      mesh = surface(o, b)
    return { b, mesh, o, test: partition(mesh) }
  })
  const hook = surface(board.children.find((o) => o.name === 'Крюк под скамьёй'))
  const againstHook = partition(hook)
  const bench = surface(board),
    test = partition(bench)
  bench.skin()
  const inv = board.matrixWorld.clone().invert(),
    p = new T.Vector3()
  let closest = Infinity
  const far = X(1671) - 0.81
  for (let i = 0; i <= 394; i++) {
    for (const tick of w.animate) tick(i / 20)
    w.scene.updateMatrixWorld()
    if (![0, 55, 69, 99, 122, 170, 251, 289, 394].includes(i)) continue
    hook.skin()
    for (const { mesh, o } of bodies) {
      mesh.skin()
      let top = Infinity
      for (const pt of mesh.points) {
        assert(pt.y > 0, 'Through ice ' + o.name)
        closest = Math.min(closest, far - pt.x)
        p.copy(pt).applyMatrix4(inv)
        if (Math.abs(p.z) < 0.125) top = Math.min(top, p.y - 0.084)
      }
      const hit = test(mesh) ?? againstHook(mesh)
      if (hit)
        assert.fail(JSON.stringify([i / 20, hit.a, hit.b, hit.point.clone().applyMatrix4(inv).toArray()]))
      assert(top >= 0 && top < 0.009, o.name + ' ' + top)
    }
    const hit = bodies[0].test(bodies[1].mesh)
    if (hit)
      assert.fail(JSON.stringify([i / 20, hit.a, hit.b, hit.point.clone().applyMatrix4(inv).toArray()]))
  }
  for (const pt of bench.points) closest = Math.min(closest, far - pt.x)
  assert(closest > 0.378)
  assert.deepEqual(
    audio.map((a) => a[2]),
    ['linen', 'shortGasp', 'caughtBreath', 'rub']
  )
  assert(audio.every(([x, z, , y]) => [x, y, z].every(Number.isFinite)))
  w.motion = 'still'
  const pose = (t) => {
    for (const tick of w.animate) tick(t)
    return bodies.flatMap(({ b }) => b.flatMap((m) => m.toArray()))
  }
  assert.deepEqual(pose(1.007), pose(6.15))
  console.log(cpu ? 'lite' : 'full', closest, audio.length)
}
