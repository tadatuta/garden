import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import { blueFruit } from '../src/world/blueFruit.js'
import duck, { blueDuckFeet } from '../src/world/scenes/blue.js'
import { surface, partition } from './mesh-contact.mjs'
import { voices, locate } from '../src/acoustics.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const scene = new T.Scene()
  const w = { cpu, height, scene, animate: [], paints: [], cast: [], block() {} }
  const rind = surface(blueFruit(w))
  duck(w)
  scene.updateMatrixWorld()
  const at = (name) => scene.getObjectByName(name)
  const pos = (o) => o.getWorldPosition(new T.Vector3())
  const head = at('Движение головы утки')
  const voice = voices(w).filter((s) => s.object === head)
  assert.equal(voice.length, 1)
  const [period, cue] = voice[0].cue
  assert.equal(cue, 5.45)
  const berry = at('Ягода между створками клюва')
  const beak = [at('Контакт ягоды с верхней створкой'), at('Контакт ягоды с нижней створкой')]
  const feet = [at('Опора ближней лапы утки'), at('Опора дальней лапы утки')]
  const supports = blueDuckFeet().map((p) => new T.Vector3(...p))
  const eye = new T.Vector3(-3, 4, 38)
  const q = new T.Vector3()
  const body = at('Пёстрая утка на синем плоде')
  const test = partition(rind)
  const parts = []
  body.traverse((o) => {
    if (o.isMesh) parts.push(surface(o))
  })
  for (const m of parts) partition(m)
  rind.skin()
  for (const point of supports) {
    let gap = Infinity
    for (const { tri } of rind.tris)
      gap = Math.min(gap, tri.closestPointToPoint(point, q).distanceTo(point))
    assert(gap < 0.005, 'Unseated foot ' + gap)
  }
  const reference = pos(berry)
  for (let k = 0; k <= 480; k++) {
    const t = (period * k) / 240
    for (const fn of w.animate) fn(t, eye)
    scene.updateMatrixWorld()
    if (!(k % 240)) assert(pos(berry).distanceTo(reference) < 1e-6)
    for (const tip of beak) assert(Math.abs(pos(berry).distanceTo(pos(tip)) - 0.0891) < 1e-6)
    for (const [i, foot] of feet.entries()) assert(pos(foot).distanceTo(supports[i]) < 1e-7)
    assert(locate(voice[0], q).distanceTo(head.localToWorld(new T.Vector3(-7.35, -3.35, 0))) < 1e-6)
    if (k % 10 === 0)
      for (const m of parts) {
        m.skin()
        const hit = test(m)
        if (hit) assert.fail(hit.b + ' crosses the rind at ' + t + ' ' + hit.point.toArray())
      }
  }
  console.log(
    cpu ? 'lite' : 'full',
    'both feet supported, berry held by both jaws, two cycles, voice follows skull'
  )
}
