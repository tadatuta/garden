import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { voices, locate } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { eastRiver } from '../src/world/eastRiver.js'
import { crossedCue, cueSpeed } from '../src/world/events.js'
import { terrainY } from '../src/world/grove.js'
import { assertClear, failPose, surface, partition } from './lib/contacts.mjs'
import { terrain } from './lib/terrain.mjs'
import { gap } from './mesh-contact.mjs'

const ground = terrain()
for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, ground, scene: new Scene(), animate: [], paints: [], cast: [] }
  const { fruit, pull, lift, knight, bank } = eastRiver(w)
  const objects = [fruit, ...Object.values(pull), ...Object.values(lift), ...Object.values(knight)]
  const joints = new Map([
    [pull.head, pull.o],
    [pull.hand, pull.o],
    [lift.head, lift.o],
    [knight.helm, knight.tailcoat],
    [knight.glove, knight.tailcoat],
  ])
  const arms = [pull.hand, knight.glove]
  for (const { body, head, arms: pair } of bank) {
    objects.push(body, head, ...pair)
    for (const o of [head, ...pair]) joints.set(o, body)
    arms.push(...pair)
  }
  const skins = new Map()
  function part(object, include) {
    const s = surface(object, undefined, include)
    s.hit = partition(s)
    return s
  }
  for (const o of objects) skins.set(o, part(o))
  // A pivot lies inside the shoulder. Check the more distant triangles
  // separately so a hand cannot pass through the knee or chest.
  const distal = arms.map((o) => [
    part(o, (...v) => v.every((p) => p.length() > 0.158)),
    skins.get(joints.get(o)),
  ])
  const pose = (t) => {
    for (const f of w.animate) f(t)
    w.scene.updateMatrixWorld()
    for (const skin of skins.values()) skin.skin()
  }
  pose(0)
  const start = objects.map((o) => o.matrixWorld.clone())
  const checkSupport = (o, other, when, t) => {
    const area = { tris: skins.get(o).tris.filter(({ tri }) => when(tri.a)) }
    const d = gap(area, null, skins.get(other))
    if (!(d < 0.005))
      failPose('Lost grip or seat at ' + d, t, [o.name, other.name], o.getWorldPosition(new Vector3()))
  }
  // Both rigid supports share the frame of the moving fish.
  const rider = knight.fish.getWorldPosition(new Vector3())
  checkSupport(knight.tailcoat, knight.fish, (p) => p.z - rider.z < 0.15, 0)
  checkSupport(knight.tailcoat, knight.fish, (p) => p.z - rider.z > 0.15, 0)
  checkSupport(pull.o, fruit, (p) => p.y > 0.78, 0)
  for (const [i, { body }] of bank.entries()) {
    const anchor = body.parent.position
    const lows = { near: Infinity, far: Infinity }
    if (i) lows.seat = Infinity
    for (const p of skins.get(body).points) {
      const key =
        i && p.x - anchor.x > -0.2 ? 'seat' : p.z - anchor.z < [0, 0.22, 0.218][i] ? 'far' : 'near'
      lows[key] = Math.min(lows[key], p.y - terrainY(ground, p.x, p.z))
    }
    for (const [point, d] of Object.entries(lows))
      if (!(d >= -1e-5 && d < 0.005)) failPose('Bad support at ' + d, 0, [body.name, point], anchor)
  }
  const sounds = voices(w).filter((o) => o.detailKey)
  assert.equal(sounds.length, 6)
  assert.equal(new Set(sounds.map((o) => o.detailKey)).size, 6)
  const peaks = { huff: 22, sigh: 7, chuckle: 2 }
  for (const source of sounds) {
    assert(source.detailKey.startsWith('rivers/east-') && source.event)
    const [period, at] = source.cue
    assert.equal(crossedCue(at, at, period, at), null)
    assert.equal(crossedCue(at + 0.07, at - 0.07, period, at), null)
    assert.equal(crossedCue(0, at, period, at), null)
    for (let i = 0; i <= 1; i++) {
      const t = at + i * period
      assert.equal(crossedCue(t - 0.1, t, period, at), i)
      pose(t)
      const point = locate(source, new Vector3())
      assert(Number.isFinite(point.length()))
      if (peaks[source.name]) {
        const p = source.object.geometry.attributes.position
        pose(t - 0.01)
        const rest = p.array.slice()
        pose(t + peaks[source.name] / (20 * source.pitch * cueSpeed(source.cueSeed, i)))
        assert(
          p.array.some((v, j) => j % 3 === 1 && rest[j] - v > 0.01),
          'No mouth motion at ' + source.detailKey
        )
      }
      if (source.object !== pull.hand) continue
      assert.equal(source.name, 'sluice')
      const ring = w.scene.getObjectByName('Волна от пальцев')
      assert(ring.visible && Math.hypot(point.x - ring.position.x, point.z - ring.position.z) < 1e-6)
      assert(Math.abs(point.y) < 1e-6 && Math.abs(skins.get(pull.hand).box.min.y) < 1e-6)
      pose(t - 0.01)
      assert(!ring.visible && skins.get(pull.hand).box.min.y > 0)
      pose(t + 0.01)
      assert(ring.visible && skins.get(pull.hand).box.min.y < 0)
    }
  }
  for (let frame = 0; frame <= 128; frame++) {
    const t = frame / 8
    pose(t)
    for (const [i, o] of objects.entries()) {
      const s = skins.get(o)
      for (let j = 0; j < i; j++) {
        const other = objects[j]
        const hit = s.hit(skins.get(other))
        if (joints.get(o) === other) {
          if (!hit)
            failPose('Joint separated', t, [o.name, other.name], o.getWorldPosition(new Vector3()))
        } else assertClear(hit, t)
      }
      if (s.box.min.y < 0)
        for (const p of s.points)
          if (p.y < 0 && p.y < terrainY(ground, p.x, p.z))
            failPose('Contact with river bed', t, [o.name], p)
    }
    for (const [hand, body] of distal) {
      hand.skin()
      assertClear(hand.hit(body), t)
    }
    const ball = lift.ball.getWorldPosition(new Vector3())
    for (const d of [-1, 1])
      checkSupport(lift.o, lift.ball, (p) => p.y > ball.y - 0.34 && d * (p.x - ball.x) > 0, t)
  }
  for (const [i, o] of objects.entries())
    if (o.matrixWorld.elements.some((x, j) => Math.abs(x - start[i].elements[j]) > 1e-7))
      failPose('Cycle seam', 16, [o.name], o.getWorldPosition(new Vector3()))
  console.log('eastRiver', cpu ? 'lite' : 'full', '129 poses, grips, feet, seats, waterline and 6 cues')
}
