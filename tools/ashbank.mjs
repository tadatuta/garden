import { checkStudy } from './lib/study.mjs'
import { terrain as makeTerrain } from './lib/terrain.mjs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { height, X, Z } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { fugitives } from '../src/world/embers/index.js'
import { perform } from '../src/world/rig.js'
import { routes, travel } from '../src/world/walk.js'
import { arrange } from '../src/world/arrangement.js'
import { locate, voices } from '../src/acoustics.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    r: randomSeed(2143019306),
    blocks: [],
    block(...b) {
      this.blocks.push(b)
    },
    height,
    paints: [],
    cast: Array(68),
    ground: makeTerrain(),
  }
  for (let i = 0; i < 15; i++) w.r()
  fugitives(w)
  w.cast = w.cast.slice(68)
  for (const template of w.poses.values()) {
    assert(!w.cast.some((a) => a.o === template), 'Bank portrait reused as a template')
  }
  arrange(w)
  for (const actor of w.cast) if (actor.study) checkStudy(actor)
  w.scene.updateMatrixWorld()
  // During a patrol the guard turns away from the fire to watch
  // the path. Check the intended focus before setting off.
  const pair = w.cast.slice(0, 2)
  for (const actor of pair) {
    perform(w, actor.character.cue[1], new T.Vector3())
    assert(actor.fixation > 0.65, 'Missing fire response ' + actor.o.name)
  }
  const pikeman = w.cast[2]
  assert.equal(pikeman.focusTarget, pair[1])
  perform(w, pair[1].character.cue[1] + 1.2, new T.Vector3())
  assert(pikeman.fixation > 0.8, 'Lost the neighbouring guard at the sound of his clasp')
  const washer = w.cast[4]
  assert(washer.body.feminine && washer.pose === 'kneel')
  assert.equal(washer.focusTarget, w.cast[13])
  perform(w, washer.character.cue[1], new T.Vector3())
  assert(washer.fixation > 0.73, 'Missed the guard on the far slope')
  const dyer = w.cast[3]
  assert(dyer.body.feminine && dyer.pose === 'bend')
  assert.equal(dyer.character.voice, 'sigh')
  const [period, at] = dyer.character.cue
  for (let cycle = 0; cycle < 3; cycle++) {
    const start = at + cycle * period
    perform(w, start - 0.32, new T.Vector3())
    assert.equal(dyer.character.lip, 0)
    assert(dyer.fixation > 0.65, 'Eyes should lead the sigh')
    perform(w, start + 0.34, new T.Vector3())
    assert(dyer.character.lip > 0.55, 'Missing breath at the bank')
    perform(w, start + 1.3, new T.Vector3())
    assert.equal(dyer.character.lip, 0)
  }
  const [ford, guard, eddy] = w.cast.slice(5, 8)
  assert.equal(ford.focusTarget, dyer)
  assert.equal(guard.focusTarget, pair[0])
  assert(eddy.focusTarget.isVector3)
  const pool = eddy.focusTarget
  assert(Math.abs(terrainY(w.ground, pool.x, pool.z) - pool.y) < 0.001)
  for (const a of [ford, guard]) {
    const other = a.focusTarget
    const at = other.character.cue[1]
    perform(w, at + 1.7, new T.Vector3())
    assert(a.fixation > 0.63, 'Lost the neighbouring voice ' + a.o.name)
  }
  const sigh = eddy.character.cue[1]
  perform(w, sigh - 0.55, new T.Vector3())
  assert(eddy.fixation > 0.75 && eddy.character.lip === 0)
  perform(w, sigh + 0.34, new T.Vector3())
  assert(eddy.character.lip > 0.5)
  perform(w, sigh + 1.8, new T.Vector3())
  assert.equal(eddy.character.lip, 0)
  const [ringer, hawk, fairGuard] = w.cast.slice(8, 11)
  for (const a of [ringer, hawk, fairGuard]) {
    assert(a.focusTarget?.isVector3)
    const at = a.character.cue[1]
    perform(w, at - 0.43, new T.Vector3())
    assert(a.fixation > 0.72, a.o.name + ' missed the slope')
    perform(w, at + 0.35, new T.Vector3())
    if (a === ringer) assert(a.character.lip > 0.2)
    else assert.equal(a.character.voice, 'chain')
  }
  routes(w, cpu ? 'roam' : 'near')
  const sound = voices(w).filter((s) => s.actor)
  assert.equal(new Set(sound.map((s) => s.object.name)).size, 21)
  assert.equal(new Set(sound.map((s) => s.cue[1])).size, 21)
  const chain = sound.find((s) => s.actor === pikeman)
  assert.equal(chain.bone, pikeman.b[2])
  assert.deepEqual(chain.point.toArray(), pikeman.character.pin)
  const eye = new T.Vector3(),
    p = new T.Vector3(),
    m = new T.Matrix4()
  const brooch = fairGuard.o.getObjectByName('Застёжка · ' + fairGuard.o.name)
  const ring = sound.find((s) => s.actor === fairGuard)
  const link = brooch.geometry.attributes.joints
  for (let i = 0; i < link.count; i++) {
    assert.equal(link.getX(i), 2)
    assert.equal(link.getZ(i), 0)
  }
  const watchman = w.cast[19]
  const pin = watchman.o.getObjectByName('Застёжка · ' + watchman.o.name)
  const clang = sound.find((s) => s.actor === watchman)
  const centre = new T.Vector3()
  const shaft = w.scene.getObjectByName('Пика · Седой страж у костра')
  const patrol = [
    [hawk, 0.004, 0.108],
    [fairGuard, 0.005, 0.097],
  ].map(([a, offset, lift]) => {
    const source = sound.find((s) => s.actor === a)
    assert.equal(source.bone, a.b[2])
    assert.deepEqual(source.point.toArray(), a.character.pin)
    const staff = w.scene.getObjectByName('Пика · ' + a.o.name)
    assert(staff)
    return { a, staff, offset, lift }
  })
  const soles = w.cast.flatMap((a) =>
    a.body.legs.map(({ thigh, d }) => {
      const { position, joints } = a.o.geometry.attributes,
        points = []
      for (let j = 0; j < position.count; j++) {
        if (joints.getX(j) === thigh + 2) points.push(new T.Vector3().fromBufferAttribute(position, j))
      }
      assert(points.length)
      return { a, d, bone: a.b[thigh + 2], points }
    })
  )
  let low = 10,
    high = -10,
    maxFoot = 0,
    lip = 0,
    firm = 0,
    swings = 0
  for (let frame = 0; frame <= 400; frame++) {
    const t = frame * 0.088
    eye.set(X(1650) + 9 * Math.cos(t * 0.31), 2, Z(307) + 3 * Math.sin(t * 0.541))
    travel(w, t, eye)
    w.scene.updateMatrixWorld()
    perform(w, t, eye)
    for (const actor of pair) {
      assert(actor.fixation <= 1 - (actor.stride?.weight ?? 0) + 1e-6)
    }
    const salter = pair[0].character
    const local = (t % salter.cue[0]) - salter.cue[1]
    if (local >= 0 && local < 1.06) lip = Math.max(lip, salter.lip)
    // The spatial player uses only 864 ms of the source at about 0.84x.
    if (local >= 1.06 && local < 2.4) assert.equal(salter.lip, 0)
    centre.copy(ring.point).applyMatrix4(fairGuard.b[2]).applyMatrix4(brooch.matrixWorld)
    assert(locate(ring, p).distanceTo(centre) < 1e-6, 'Clasp left the chest pivot at ' + t)
    pin.getWorldPosition(centre)
    assert(locate(clang, p).distanceTo(centre) < 1e-6, 'Pin and steel sound drifted apart')
    for (const { a, staff, offset, lift } of patrol) {
      const { x, y, z } = staff.position
      const gap = offset + lift * (a.stride?.weight ?? 0) * a.o.scale.y
      assert(
        Math.abs(y - terrainY(w.ground, x, z) - gap) < 0.0001,
        staff.name + ' lost the ground at ' + t
      )
    }
    assert(shaft.visible)
    const { x, y, z } = shaft.position
    const lift = 0.14 * (pair[1].stride?.weight ?? 0) * pair[1].o.scale.y
    assert(Math.abs(y - terrainY(w.ground, x, z) - 0.005 - lift) < 1e-5, 'Floating spear')
    for (const { a, bone, points, d } of soles) {
      let gap = Infinity
      m.multiplyMatrices(a.o.matrixWorld, bone)
      for (const v of points) {
        p.copy(v).applyMatrix4(m)
        gap = Math.min(gap, p.y - terrainY(w.ground, p.x, p.z))
      }
      const lift = a.stride?.feet?.[d < 0 ? 0 : 1]?.lift || 0
      if (lift > 0) swings++
      else firm++
      maxFoot = Math.max(maxFoot, lift)
      const delta = gap - lift * a.o.scale.y
      low = Math.min(low, delta)
      high = Math.max(high, delta)
    }
  }
  console.log(w.motion, w.walkers.length, firm, swings, maxFoot, low, high)
  assert(lip > 0.56)
  assert(swings > 0 && maxFoot > 0.1)
  assert(low >= -0.0001 && high <= 0.0011)
}
