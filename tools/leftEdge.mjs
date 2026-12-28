import { edgeFlight } from '../src/world/edgeFlight.js'
import { edgeBlackbird } from '../src/world/edgeBlackbird.js'
import { edgeShadow } from '../src/world/edgeShadow.js'
import { edgeBirdSeat } from '../src/world/edgeBirdSeat.js'
// The standing group at the left edge of the foreground meadow.
import assert from 'node:assert/strict'
import * as T from 'three'
import { voices, locate } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { edgePear } from '../src/world/edgePear.js'
import { edgeListener } from '../src/world/edgeListener.js'
import { edgeReach } from '../src/world/edgeReach.js'
import { edgeApple } from '../src/world/edgeApple.js'
import { terrainY } from '../src/world/grove.js'
import { height } from '../src/world/map.js'
import { person } from '../src/world/people.js'
import { perform } from '../src/world/rig.js'
import { surface, partition, gap, shoulderContact } from './mesh-contact.mjs'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    height,
    scene: new T.Scene(),
    paints: [],
    blocks: [],
    animate: [],
    block(...p) {
      this.blocks.push(p)
    },
  }
  w.ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
  const pos = w.ground.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)))
  const portraits = [
    [edgeApple, 'lift'],
    [edgeReach, 'reach'],
    [edgePear, 'stand'],
    [edgeListener, 'open'],
    [edgeBirdSeat, 'kneel'],
    [edgeShadow, 'sit'],
  ]
  const people = portraits.map(([build, pose], i) => {
    const t = i * 2.399 + 488 * 0.69,
      d = Math.sqrt((i + 1) / 8)
    const o = person(w, 488 + 28 * d * Math.sin(t), 911 + 46 * d * Math.cos(t), 2.51, 0, pose, i % 3)
    o.actor.id = 504 + i
    build(w, o, i === 3 ? w.cast[2] : undefined)
    return o
  })
  const pear = surface(people[2].children[0])
  const loadHit = partition(pear)
  const hold = [0, 0]
  assert.equal(people[3].actor.focusTarget(), people[2].actor)
  const bird = edgeBlackbird(w, people[4].actor)
  const birdSkin = surface(bird, bird.actor.b)
  const birdHit = partition(birdSkin)
  const feet = [-1, 1].map((d) => {
    const { position } = bird.geometry.attributes
    const pads = new Set(
      birdSkin.points.filter((pt, i) => position.getY(i) < 0.006 && position.getZ(i) * d > 0)
    )
    return { tris: birdSkin.tris.filter(({ tri }) => pads.has(tri.a)) }
  })
  const flight = edgeFlight(w)
  const wing = surface(flight, flight.actor.b)
  const wingHit = partition(wing)
  const sources = voices(w)
  const call = sources.find((s) => s.actor === flight.actor)
  assert.deepEqual(call.cue, [12.6, 4.26])
  assert.equal(call.bone, flight.actor.b[3])
  const chirp = sources.find((s) => s.actor === bird.actor)
  assert.equal(chirp.bone, bird.actor.b[3])
  assert.deepEqual(chirp.cue, [13.28, 5.24])
  const parts = people.map((o) => {
    const a = o.actor
    if (a.study) {
      assert.equal(a.study(0).fix, 0)
      assert.equal(a.study(a.body.face.breathPeriod).fix, 0)
    }
    const voice = sources.find((s) => s.actor === a)
    const face = a.body.face
    assert.equal(voice.bone, a.b[face.slot])
    assert.deepEqual(voice.cue, [face.breathPeriod, face.breathAt - 0.29])
    const body = surface(o, a.b, undefined, a.birdPerch?.crownPoint)
    return { a, body, hit: partition(body), voice, anchor: new T.Vector3(), travel: 0 }
  })
  w.scene.updateMatrixWorld()
  const fold = shoulderContact(parts[2].body)
  const eye = new T.Vector3(-31.2, 4.53, 45.48)
  const point = new T.Vector3()
  const line = new T.Line3()
  const period = Math.max(...parts.map(({ a }) => a.body.face.breathPeriod))
  for (let frame = 0; frame <= 72; frame++) {
    if (frame === 19) eye.set(-28.94, 4.48, 42.95)
    if (frame === 52) eye.set(-32.6, 4.31, 39.8)
    const t = (frame * period) / 36
    perform(w, t, eye)
    w.scene.updateMatrixWorld()
    for (const part of parts) part.body.skin()
    pear.skin()
    birdSkin.skin()
    wing.skin()
    assert(!wingHit(birdSkin) && !wingHit(pear), 'flight path at ' + t)
    for (const { body } of parts) {
      const clip = wingHit(body)
      if (clip) assert.fail(clip.a + ' in ' + clip.b + ' at ' + t)
    }
    if (frame % 6 === 0) {
      for (const foot of feet) {
        const clearance = gap(foot, 0, parts[4].body)
        assert(clearance > 0 && clearance < 0.002, 'perch ' + clearance)
      }
    }
    const crease = fold()
    if (crease) assert.fail(crease.a + ' intersects ' + crease.b + ' at ' + t)
    for (const [i, part] of parts.entries()) {
      const { a, body, hit, voice, anchor } = part
      const peck = birdHit(body)
      if (peck) assert.fail(peck.a + ' in ' + peck.b + ' at ' + t)
      const contact = loadHit(body)
      if (contact) assert.fail(contact.b + ' in fruit at ' + t + ' ' + contact.point.toArray())
      if (i === 2 && frame % 6 === 0)
        for (const [k, arm] of a.body.arms.entries())
          hold[k] = Math.max(hold[k], gap(body, arm.id + 2, pear))
      locate(voice, point)
      if (!frame) anchor.copy(point)
      part.travel = Math.max(part.travel, point.distanceTo(anchor))
      for (const neighbour of parts.slice(i + 1)) {
        const cross = hit(neighbour.body)
        if (cross) assert.fail(cross.a + ' and ' + cross.b + ' at ' + t + ' ' + cross.point.toArray())
      }
      for (const { id, shoulder, elbow, wrist, knuckle } of a.body.arms) {
        for (const [j, start, end, radius] of [
          [id, shoulder, elbow, 0.045],
          [id + 1, elbow, wrist, 0.04],
          [id + 2, wrist, knuckle, 0.032],
        ]) {
          line.start.fromArray(start).applyMatrix4(a.b[j])
          line.end.fromArray(end).applyMatrix4(a.b[j])
          for (const ball of a.shell) {
            line.closestPointToPoint(ball.local, true, point)
            if (j === id && point.distanceTo(line.start) < 1e-5) continue
            assert(
              point.distanceTo(ball.local) > ball.radius + radius - 0.005,
              a.id + ' arm ' + j + ' into torso at ' + t
            )
          }
        }
      }
      if (frame % 6) continue
      for (const { thigh } of a.body.legs) {
        let low = Infinity
        for (const { bone, tri } of body.tris)
          if (bone === thigh + 2)
            for (const p of [tri.a, tri.b, tri.c]) low = Math.min(low, p.y - terrainY(w.ground, p.x, p.z))
        assert(low > 0 && low < 0.01, a.id + ' toes ' + low)
      }
    }
  }
  assert(
    hold.every((distance) => distance < 0.01),
    'pear out of hand ' + hold
  )
  console.log('hold', hold)
  for (const { a, travel } of parts) {
    assert(travel > 0.002, a.id + ' stationary voice')
    console.log(cpu ? 'lite' : 'full', a.id, travel)
  }
}
