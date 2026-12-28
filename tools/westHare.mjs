import assert from 'node:assert/strict'
import { Line3, Ray, Scene, Vector3 } from 'three'
import { locate, voices } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { crossedCue } from '../src/world/events.js'
import { beginScene, resumeCast } from '../src/world/identity.js'
import { perform } from '../src/world/rig.js'
import { westHare } from '../src/world/westHare.js'
import { westLongbill } from '../src/world/westLongbill.js'
import { assertClear, failPose, partition, surface } from './lib/contacts.mjs'
import { gap } from './mesh-contact.mjs'

const up = new Vector3(0, 1, 0)
const ray = new Ray()
const hit = new Vector3()

function heightAt(triangles, point, direction) {
  const sign = direction.y
  ray.set(hit.copy(point).addScaledVector(direction, -0.25), direction)
  // Ray#set copies the origin. The same vector can hold the intersection.
  let height = sign * Infinity
  for (const {
    tri: { a, b, c },
  } of triangles)
    if (ray.intersectTriangle(a, b, c, false, hit) && sign * hit.y < sign * height) height = hit.y
  return height
}

const eye = new Vector3()
const sound = new Vector3()
const reference = new Vector3()
const sample = new Vector3()
const nearEar = new Line3(),
  farEar = new Line3()

function earProbe(line, o, from, tip, root, end) {
  line.start.fromArray(from).applyMatrix4(root).applyMatrix4(o.matrixWorld)
  line.end.fromArray(tip).applyMatrix4(end).applyMatrix4(o.matrixWorld)
}

for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, scene: new Scene(), cast: [], paints: [], block() {} }
  beginScene(w, 'garden')
  resumeCast(w, 609 + (cpu ? 0 : 2), 28)
  const bird = westLongbill(w)
  const o = westHare(w, bird)
  const a = o.actor
  assert.equal(bird.actor.id, cpu ? 610 : 612)
  assert.equal(a.key, 'garden/bill-hare')
  assert(a.carrier && a.collider === undefined)
  assert.equal(o.parent, bird)
  w.scene.updateMatrixWorld()
  const voice = voices(w).find((source) => source.actor === a)
  assert.equal(voice.name, 'brush')
  assert(voice.event && voice.range < 5 && voice.gain < 0.05)
  assert.equal(voice.bone, a.b[a.beast.voiceJoint])
  assert.deepEqual(voice.cue, a.beast.voiceCue)
  const [period, at] = voice.cue
  assert.equal(crossedCue(at - 0.03, at + 0.03, ...voice.cue), 0)
  assert.equal(crossedCue(period + at - 0.03, period + at + 0.03, ...voice.cue), 1)
  assert.equal(crossedCue(at, at, ...voice.cue), null)

  const hare = surface(o, a.b)
  partition(hare)
  const skin = surface(bird, bird.actor.b, (...points) =>
    points.some(({ x, y }) => x > 0.3 && x < 1.47 && y > 0.85)
  )
  const birdCrosses = partition(skin)
  const skull = surface(bird, bird.actor.b, (...points) =>
    points.every(({ x, y }) => x <= 0.47 && y >= 1.19)
  )
  partition(skull)
  const supports = a.supports.map(({ name, point, bone }) => ({
    name,
    point: bird.localToWorld(new Vector3(...point)),
    tris: hare.tris.filter((triangle) => triangle.bone === bone),
    gap: 0,
  }))
  assert.deepEqual(
    supports.map(({ name }) => name),
    ['far hind paw', 'far front paw', 'near hind paw', 'near front paw']
  )

  eye.set(-27.27, 4.21, -18.15)
  perform(w, 0.8, eye)
  assert.equal(a.noticedAt, 0.8)
  w.nextGlance = Infinity
  w.scene.updateMatrixWorld()
  const rest = a.b.map((bone) => bone.clone())
  a.update(a, 0)
  for (const [i, bone] of a.b.entries()) rest[i].copy(bone)
  const startSound = locate(voice, new Vector3())
  const events = [
    0,
    2.44,
    2.49,
    3.69,
    at,
    at + 0.15,
    at + 0.58,
    at + 0.76,
    7.18,
    7.23,
    8.4,
    8.54,
    8.78,
    9.23,
    9.93,
    10.67,
    11.41,
    14.23,
    period,
  ]
  const times = new Set([
    ...Array.from({ length: 129 }, (_, i) => (i * period) / 64),
    ...events,
    ...events.map((t) => period + t),
  ])
  let earTravel = 0,
    breath = 0,
    soundTravel = 0,
    blink = 0,
    turns = [0, 0]
  const forward = new Vector3(1, 0, 0)
  let skullGap = Infinity,
    sniffTravel = 0
  for (const t of [...times].sort((a, b) => a - b)) {
    const cycle = Number(t >= period)
    a.noticedAt = cycle * period + 8.4
    eye.set(-27.27, 4.21, cycle ? -19.9 : -18.15)
    perform(w, t, eye)
    w.scene.updateMatrixWorld()
    hare.skin()
    skin.skin()
    assertClear(birdCrosses(hare), t)
    earProbe(farEar, o, [1.189, 1.258, 0.057], [1.172, 1.418, 0.038], a.b[4], a.b[5])
    earProbe(nearEar, o, [1.247, 1.246, 0.175], [1.311, 1.411, 0.183], a.b[6], a.b[7])
    if (farEar.distanceSqToLine3(nearEar, sample, reference) < 0.045 ** 2)
      failPose('Ear capsules crossed', t, [a.key], sample)
    if (events.includes(t % period)) {
      skull.skin()
      skullGap = Math.min(skullGap, gap(hare, 0, skull), gap(hare, 1, skull))
    }
    if (hare.box.min.y < bird.position.y + 0.93)
      failPose('A vertex left the space above the beak', t, [a.key], hare.box.min)
    for (const support of supports) {
      const { name, point, tris } = support
      const roof = heightAt(skin.tris, point, sample.copy(up).negate())
      const sole = heightAt(tris, point, up)
      const gap = sole - roof
      if (Math.abs(roof - point.y) > 0.001 || !(gap > 0 && gap < 0.007)) {
        failPose(`Paw support has clearance ${Math.round(gap * 1000)} mm`, t, [a.key, name], point)
      }
      support.gap = Math.max(support.gap, gap)
    }

    if ([0, period, 2 * period].includes(t))
      assert(
        a.b.every((bone, i) => bone.equals(rest[i])),
        'The pose changed at the loop seam'
      )
    locate(voice, sound)
    reference
      .fromArray(a.beast.voicePoint)
      .applyMatrix4(a.b[a.beast.voiceJoint])
      .applyMatrix4(o.matrixWorld)
    assert(sound.distanceTo(reference) < 1e-8)
    soundTravel = Math.max(soundTravel, startSound.distanceTo(sound))
    const phase = t - cycle * period
    if (phase > 8.6 && phase < 9.35) {
      const facing = sample.copy(forward).transformDirection(a.b[1])
      turns[cycle] = Math.max(turns[cycle], (cycle ? -1 : 1) * facing.z)
    }
    earTravel = Math.max(earTravel, Math.abs(a.b[7].elements[1] - a.b[1].elements[1]))
    breath = Math.max(breath, Math.abs(a.b[2].elements[13]))
    const lidHeight = sample.setFromMatrixColumn(a.b[8], 1).length()
    blink = Math.max(blink, 1 - lidHeight)
    if (phase === 2.44 || phase === 2.49) assert(lidHeight < 0.16)
    if (phase >= at && phase <= at + 0.78)
      sniffTravel = Math.max(sniffTravel, startSound.distanceTo(sound))
    if (phase > 9.9 && phase < 10 && cycle === 0)
      assert(Math.abs(sample.copy(forward).transformDirection(a.b[1]).z) < 0.001)
  }
  assert(earTravel > 0.16 && breath > 0.004 && blink > 0.86)
  assert(soundTravel > 0.012 && sniffTravel > 0.003)
  assert(skullGap > 0.18 && Number.isFinite(skullGap))
  assert(turns.every((turn) => turn > 0.13))
  console.log(
    cpu ? 'lite' : 'full',
    times.size,
    'mesh poses,',
    2 * period,
    'seconds,',
    'maximum paw clearance (mm)',
    supports.map(({ gap }) => (gap * 1000).toFixed(2)).join(', '),
    'skull clearance (mm)',
    (1000 * skullGap).toFixed(2),
    'nose travelled (mm)',
    (1000 * soundTravel).toFixed(2)
  )
}
