import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { blueSpires } from '../src/world/blueSpires.js'
import horizon from '../src/world/scenes/horizon.js'
import { surface, crossing, partition, failPose, assertClear } from './lib/contacts.mjs'
import { cueSpeed } from '../src/world/events.js'

for (const cpu of [true, false]) {
  detail(cpu)
  let draws = 0
  const calls = new Set()
  const w = {
    scene: new T.Scene(),
    cpu,
    paints: [],
    animate: [],
    r() {
      draws++
    },
    block() {},
    cue(sound, source) {
      assert.equal(sound, 'vineCall')
      calls.add(source)
    },
  }
  blueSpires(w)
  horizon(w)
  assert.equal(draws, 510)
  w.scene.updateMatrixWorld()
  const rocks = w.scene.children.filter((o) => o.name === 'Синие скалы')
  assert.equal(rocks.length, 5)
  // Check the broken skyline and both hanging drops in the front projection.
  const ray = new T.Raycaster()
  ray.ray.direction.set(0, 0, -1)
  for (const [index, u, v, solid] of [
    [0, 172, 130, true],
    [1, 189, 135, true],
    [1, 217, 98, true],
    [2, 305, 94, true],
    [2, 319, 65, true],
    [2, 280, 123, true],
    [2, 314, 69, false],
    [2, 312, 81, false],
    [3, 372, 139, true],
    [4, 244, 134, true],
  ]) {
    const o = rocks[index]
    ray.ray.origin.set((u - 900) * 0.08, o.position.y + (196 - v) * 0.104, o.position.z + 12)
    assert.equal(ray.intersectObject(o, false).length > 0, solid, 'section ' + u + ',' + v)
  }
  const peak = surface(rocks[2])
  peak.skin()
  const hit = partition(peak)
  const moving = []
  for (let i = 1; i <= 4; i++) {
    const bird = rocks[2].getObjectByName('На синей игле ' + i)
    const legs = bird.parent.getObjectByName('Лапки · ' + bird.name)
    for (const side of [-1, 1]) {
      const pad = surface(legs, null, (p) => side * p.z > 0.012 && p.y < 0.04)
      pad.skin()
      if (!crossing(pad, peak))
        failPose('missing grip', 0, [bird.name], bird.parent.getWorldPosition(new T.Vector3()))
    }
    for (const o of [bird, ...bird.children, ...bird.children[0].children]) {
      const skin = surface(o)
      skin.skin()
      partition(skin)
      moving.push({ i, skin })
    }
  }
  for (let k = 0; k <= 400; k++) {
    const t = k / 20
    for (const f of w.animate) f(t)
    w.scene.updateMatrixWorld()
    for (const [j, { i, skin }] of moving.entries()) {
      skin.skin()
      assertClear(hit(skin), t)
      for (let a = 0; a < j; a++) if (i !== moving[a].i) assertClear(crossing(moving[a].skin, skin), t)
    }
  }
  assert.equal(calls.size, 4)
  const tree = w.scene.getObjectByName('Рощица на синей скале')
  const { cue, cueSeed, profile } = tree.userData.foley
  const bend = (t) => {
    for (const f of w.animate) f(t)
    return tree.rotation.z
  }
  for (let cycle = 0; cycle < 3; cycle++) {
    const t = cue[1] + cycle * cue[0],
      rate = profile[4] * cueSpeed(cueSeed, cycle)
    assert.equal(Math.abs(bend(t)), 0)
    assert(bend(t + 0.46 / rate) > 0.035)
    assert(bend(t + 1.15 / rate) < -0.021)
    assert.equal(Math.abs(bend(t + 2 / rate)), 0)
  }
  console.log(cpu ? 'lite' : 'full', '5 rock profiles, 8 grips, 401 samples, 4 voices, 3 gusts')
}
