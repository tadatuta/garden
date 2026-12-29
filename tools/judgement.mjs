import { foldCheck } from './lib/folds.mjs'
import { terrain as makeTerrain } from './lib/terrain.mjs'
import { detach, tailDrop, crown, hem } from '../src/world/abyss/jelly.js'
import assert from 'node:assert/strict'
import * as T from 'three'
import { voices, locate } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import { originAt } from '../src/world/abyss/fan.js'
import { contactPad } from '../src/world/abyss/crook.js'
import { prince } from '../src/world/prince.js'
import horn from '../src/world/scenes/throne.js'
import {
  catches,
  flights,
  ducatAt,
  heaves,
  mouthAt,
  period,
  plunges,
  waterline,
} from '../src/world/cycle.js'

const cpu = !process.argv.includes('--full')
detail(cpu)
const ground = makeTerrain()
const w = {
  scene: new T.Scene(),
  cpu,
  ground,
  paints: [],
  animate: [],
  after: [],
  block() {},
  uniforms: {
    sink: { value: new T.Vector3() },
    soulHem: { value: 0 },
    arrival: { value: 1 },
    secondCaptive: { value: 0 },
  },
}
prince(w, 1718, 835)
horn(w)
for (const f of w.after) f()
// The convex mirror is a separate portrait. Before its optical warp,
// the lid aperture and the two pupil transforms follow the sitter.
const bronze = w.scene.getObjectByName('Отражение в бронзе')
const sitter = w.scene.getObjectByName('Перед выпуклым зеркалом').actor
const reflected = bronze.material.uniforms.bones.value
assert(!bronze.material.defines.ARTICULATED, 'Only the likeness moves, the bronze casts a rigid shadow')
const source = sitter.body.face
const mirrorFrame = new T.Matrix4()
  .makeRotationFromEuler(new T.Euler(0.145, 0.098, -0.142, 'YXZ'))
  .setPosition(0, -0.064, 0)
  .scale(new T.Vector3(-1, 1, 1).multiplyScalar(0.165 / source.h))
  .multiply(source.inverse)
const glassInverse = mirrorFrame.clone().invert()
let open = 0,
  closed = 1
for (const t of [0, 5, 10, 15.95, 18.67, 22.43, 25, period]) {
  w.scene.updateMatrixWorld()
  sitter.update(sitter, t)
  for (const [i, j] of [
    [3, 3],
    [4, 4],
    [5, 6],
    [6, 5],
    [9, 9],
    [11, 11],
  ]) {
    const expected = mirrorFrame.clone().multiply(sitter.b[i]).multiply(glassInverse)
    assert(reflected[j].elements.every((v, k) => Math.abs(v - expected.elements[k]) < 1e-8))
  }
  open = Math.max(open, reflected[4].determinant())
  closed = Math.min(closed, reflected[4].determinant())
}
assert(open > 0.7 && closed < 0.04)
const { head, chair, lower, upper, shell, coins, flow, left, right, hood, face, heel } = w.judgement
const { jet, pool } = flow
const { waveCount, waves } = pool.material.uniforms
const parts = [head, chair, lower, upper, shell, ...coins, left, right, hood, jet, pool, head.children[0]]
const origin = shell.position.clone()
assert(shell.material.transparent && shell.material.side === T.DoubleSide)
assert.equal(shell.material.depthWrite, false)
assert.equal(coins.length, 3)
const cast = w.cast.filter((a) => parts.includes(a.o))
const ensemble = [lower, upper, left, right, hood]
const sounds3d = voices(w)
const principal = cast.find((a) => a.o === head)
const flock = principal.flock
assert.equal(flock.length, 5)
const calls = sounds3d.filter((s) => s.object === head)
assert.equal(calls.length, 15)
assert.equal(calls.filter((s) => s.name === 'wings').length, 3)
assert.equal(calls.filter((s) => s.bone === principal.b[18]).length, 2)
const flight = flock.map(({ slot, point, bird }) => {
  const source = calls.find((s) => s.bone === principal.b[slot])
  assert(source && source.cue[1] === bird.voice[3])
  return { source, point: new T.Vector3(...point), slot, p: new T.Vector3(), spread: 0 }
})
const span = new T.Vector3(),
  breast = new T.Vector3()
const breaths = sounds3d.filter((s) => ensemble.includes(s.object))
assert.equal(breaths.length, ensemble.length)
assert.equal(new Set(breaths.map((s) => s.cue?.[1])).size, ensemble.length)
const atLip = new T.Vector3(),
  p3 = new T.Vector3()
for (const s of breaths) {
  assert(s.event && s.cue[0] === period && s.cue[1] > 4 && s.cue[1] < 28)
  assert(s.bone === s.actor.b[s.slot])
}
const joints = (o) => cast.find((a) => a.o === o).b
assert.equal(cast.length, 6)
assert.equal(w.uniforms.sink.value.z, 1.536)
assert(Math.abs(pool.position.y - origin.y - waterline) < 1e-8)
for (const o of parts) {
  assert(o.parent === w.scene || o.parent === head)
  for (const attr of Object.values(o.geometry.attributes))
    assert(attr.array.every(Number.isFinite), o.name)
}
let seconds = 0
const hits = [],
  sounds = []
w.chime = (x, z, k, y, flat) => hits.push({ x, y, z, k, flat, seconds })
w.pitSound = (x, z, kind, y = 0) => sounds.push({ x, z, kind, y, seconds })
function frame(t) {
  seconds = t
  for (const fn of w.animate) fn(t)
  for (const actor of cast) actor.update(actor, t)
  w.scene.updateMatrixWorld()
  for (const [i, flier] of flight.entries()) {
    const { point, slot, p, source } = flier
    const b = principal.b
    p.copy(point).applyMatrix4(b[slot])
    flier.scale = Math.cbrt(b[slot].determinant())
    if (flier.scale > 0.01) assert(head.boundingSphere.containsPoint(p), 'Bird culled in flight')
    if (flier.scale > 0.98) {
      for (const back of flight.slice(0, i))
        if (back.scale > 0.98)
          assert(p.distanceTo(back.p) > 0.37, 'Bird spacing ' + [t, i, p.distanceTo(back.p)])
      const x = breast.copy(p).applyMatrix4(head.matrixWorld).x - origin.x
      if (x < -14) flier.exits = (flier.exits ?? 0) | (t % period < 11 ? 1 : 2)
    }
    for (const side of [1, 2]) {
      const joint = b[slot + side]
      assert(span.copy(point).applyMatrix4(joint).distanceTo(p) < 0.00001)
      const wing = span.set(0, 0, 1).transformDirection(joint)
      flier.spread = Math.max(flier.spread, wing.angleTo(breast.set(0, 0, 1).transformDirection(b[slot])))
    }
    assert(locate(source, span).distanceTo(breast.copy(p).applyMatrix4(head.matrixWorld)) < 0.0001)
  }
  for (const sound of breaths) {
    const face = sound.actor.face ?? sound.actor.faces[0]
    const lip = atLip
      .set(0, -0.49, 0.73)
      .multiplyScalar(face.h)
      .applyMatrix4(face.frame)
      .applyMatrix4(sound.bone)
      .applyMatrix4(sound.object.matrixWorld)
    assert(lip.distanceTo(locate(sound, p3)) < 0.001)
  }
  assert(waveCount.value <= waves.value.length)
  assert(jet.count <= jet.instanceMatrix.count)
  // Each side of the hinge must reach the same elbow. Match the
  // forearm to the actual palm frame, even at maximum extension.
  const bones = w.judgement.chairBones
  const shoulder = new T.Vector3(-1.03, 9.882, -0.723)
  const rest = new T.Vector3(-2.330607, 8.613122, -1.075946)
  const elbow = rest.clone().applyMatrix4(bones[17])
  const wrist = new T.Vector3(-2.24, -0.664, -0.197).applyMatrix4(bones[16])
  assert(elbow.distanceTo(rest.applyMatrix4(bones[18])) < 1e-5)
  assert(Math.abs(elbow.distanceTo(shoulder) - 1.851) < 1e-5)
  assert(Math.abs(elbow.distanceTo(wrist) - 1.748) < 1e-5)
  assert(wrist.distanceTo(new T.Vector3(-3.281785, 9.677, -0.066526).applyMatrix4(bones[18])) < 1e-5)
  const knot = new T.Vector3(-2.774, -0.505, 0.411)
    .applyMatrix4(bones[16])
    .applyMatrix4(chair.matrixWorld)
  const peg = new T.Vector3(1.168, -0.251, 0.021).applyMatrix4(w.judgement.horn.matrixWorld)
  assert(peg.distanceTo(knot) < 1e-5, 'Horn separated from the palm')
  const snapshot = [
    ...w.judgement.chairBones.slice(1, 23).flatMap((b) => b.elements),
    ...parts.flatMap((o) => [...o.matrix.elements, Number(o.visible)]),
    ...cast.flatMap((a) => a.b.flatMap((b, i) => (a === principal && i > 0 && i < 16 ? [] : b.elements))),
    ...jet.instanceMatrix.array.subarray(0, jet.count * 16),
    ...waves.value.slice(0, waveCount.value).flatMap((v) => v.toArray()),
    shell.material.uniforms.pressure.value,
    shell.material.uniforms.crest.value,
    shell.material.uniforms.wash.value,
    ...film.array.subarray(0, 3),
    ...film.array.subarray(-3),
  ]
  assert(snapshot.every(Number.isFinite))
  return snapshot
}
function same(a, b) {
  assert.equal(a.length, b.length)
  const offset = a.findIndex((x, i) => Math.abs(x - b[i]) >= 1e-8)
  assert.equal(offset, -1, 'Pose mismatch at ' + seconds + ' s, component ' + offset)
}
const film = shell.geometry.attributes.position
const start = frame(0)
const tableau = film.array.slice()
const previousFilm = tableau.slice()
let previousVisible = true,
  emerged = false,
  submerged = false
const reference = lower.position.y
// The wrists stay planted while both shoulders carry the rolling trunk.
// Check the actual triangles at rest, intake, onset and peak of each heave.
const shoulderSkin = right.geometry.attributes.position
const checkShoulders = foldCheck(right.geometry, (i) => {
  const x = shoulderSkin.getX(i)
  return x > 1.285 && x < 1.96 && shoulderSkin.getY(i) > 0.5
})
const shoulderFrames = new Set([0])
for (const [start, duration] of heaves)
  for (const offset of [-0.32, 0, duration * 0.5]) shoulderFrames.add(Math.round((start + offset) * 30))

const passes = []
let lastCrest
for (let k = 0; k <= period * 60; k++) {
  const t = k / 30
  const current = frame(t)
  if (shoulderFrames.has(k)) checkShoulders(joints(right), `pit shoulders at ${t} s`)
  const phase = t % period
  const { pressure, crest } = shell.material.uniforms
  assert.equal(w.uniforms.secondCaptive.value, Number(phase >= 10.4 && phase < 17.5))
  if (pressure.value > 0) {
    const y = shell.position.y + crest.value * shell.scale.y
    if (lastCrest == null) passes.push(phase)
    else assert(y <= lastCrest + 1e-6, 'Membrane travelling backwards at ' + t)
    lastCrest = y
  } else lastCrest = undefined
  // Neither heel nor face can be drawn back out of the throat. A new
  // figure arrives on the lowered wrist, at the original body length.
  if (phase === 11.5 || phase === 24) {
    const thigh = new T.Vector3(-2.523, -0.336, 0.384)
      .applyMatrix4(principal.b[23])
      .applyMatrix4(head.matrixWorld)
    const hand = new T.Vector3(...contactPad)
      .applyMatrix4(w.judgement.arm)
      .applyMatrix4(chair.matrixWorld)
    assert(thigh.distanceTo(hand) < 0.42 && w.uniforms.arrival.value > 0.94)
    const face = new T.Vector3(-0.341, 0.045, 0.145).applyMatrix4(principal.b[18])
    assert(
      face.y < -0.36 && face.distanceTo(new T.Vector3(-4.019, -0.218, 0.377).applyMatrix4(heel)) > 3.41
    )
  }
  if (phase === 10.5 || phase === 20) assert(w.uniforms.arrival.value < 0.001)
  if (phase === 13 || phase === 28) assert(w.uniforms.arrival.value === 1)
  if (t % period <= 4 || t % period >= 28) {
    same(current, start)
    assert(!jet.visible && !waveCount.value && coins.every((o) => !o.visible))
  }
  if (k === 349) {
    assert(jet.count > 14 && coins.every((o) => o.visible))
    assert(joints(left)[13].elements.some((x, i) => x !== joints(left)[0].elements[i]))
    same(joints(right)[3].elements, joints(hood)[13].elements)
    same(joints(right)[13].elements, joints(hood)[14].elements)
  }
  if ([10.2, 17.1].includes(t % period))
    assert(new T.Vector3(-4.019, -0.218, 0.377).applyMatrix4(heel).length() < 0.4)
  if (t === 20) assert(upper.visible && !lower.visible && upper.position.y < reference - 6)
  // Measure every moving vertex. The draw call can only be recycled
  // after the trailing tip has sunk. The new lobe must start inside the seat.
  let min = Infinity,
    max = -Infinity
  for (let i = 1; i < film.array.length; i += 3) {
    const y = film.array[i]
    if (!Number.isFinite(y)) assert.fail('Invalid film at ' + t)
    if (shell.visible && previousVisible && y > previousFilm[i] + 1e-6)
      assert.fail('Backflow at ' + t + ', vertex ' + Math.floor(i / 3))
    min = Math.min(min, y)
    max = Math.max(max, y)
    previousFilm[i] = y
  }
  if (previousVisible && !shell.visible) {
    assert(max < waterline, 'Film disappeared in air')
    submerged = true
  }
  if (!previousVisible && shell.visible) {
    assert(submerged && min > 6.29, 'Film came back from the well')
    emerged = true
  }
  previousVisible = shell.visible
  if (phase === 0) assert.deepEqual(film.array, tableau)
  if (phase === 17) assert(lower.visible && upper.visible && min < 0 && max > 6.29)
  if (phase === 18) assert(min < waterline && max > 6.29)
  if (phase > detach && phase < 21.2) {
    assert(shell.visible && Math.abs(max - (crown - tailDrop(phase))) < 0.013)
    if (phase >= 19.7) {
      assert(max < 6.29)
      // The former opening at the chair closes as the last drop breaks free.
      const tip = film.count - 1
      const rest = shell.geometry.attributes.bindPoint
      for (let i = tip - 1; i >= 0 && rest.getY(i) > crown - 0.012; i--) {
        const dx = film.getX(i) - film.getX(tip)
        const dz = film.getZ(i) - film.getZ(tip)
        assert(Math.hypot(dx, dz) < 0.003, 'Open trailing tip at ' + t)
      }
    }
  }
  if (phase === 22) assert(!upper.visible && !lower.visible && !shell.visible)
  if (phase === 23) assert(shell.visible && min > 5.7)
  if (phase === 24 || phase === 26.6) assert(shell.visible && max > 6.29)
  if (phase === 24.5) assert(lower.visible && !upper.visible && lower.position.y > reference + 2)
  if (phase === 26.5) assert(lower.position.y < reference + 0.02 && upper.position.y > reference + 1)
  if (phase === 27.5) assert(lower.visible && upper.visible && upper.position.y < reference + 0.12)
  if (t === 16) assert(lower.position.y < reference - 1.79 && jet.count > 8)
  if (t === 19) assert(!lower.visible)
  if (t === 23) assert(lower.visible && lower.position.y > reference + 2)
  if (shell.visible) assert(Math.abs(w.uniforms.soulHem.value + 3.19 - origin.y - min) < 0.013)
}
assert(submerged && emerged)
assert(flight.every((f) => f.spread > 0.5 && f.exits === 3))
assert.deepEqual(
  hits.map((h) => h.k),
  [...flights, ...flights].map((f) => f.k)
)
hits.forEach(({ seconds, x, y, z, flat }, i) => {
  assert(Math.abs(y - pool.position.y) < 1e-7)
  const f = flights[i % flights.length]
  assert.equal(flat, f.flat)
  assert(Math.abs((seconds % period) - f.t) < 0.034)
  assert(Math.hypot(x - origin.x - f.x, z - origin.z - f.z) < 1e-7)
  assert(Math.abs(ducatAt(f.t, f).y - waterline) < 1e-7)
  assert(ducatAt(f.t + 0.1, f).y < waterline - 0.067)
  assert(ducatAt(f.t - 0.1, f).y > waterline + 0.067)
})
assert.equal(passes.length, 4)
for (const [i, t] of passes.entries()) {
  const onset = i % 2 ? 16.56 : 9.82
  assert(t > onset && t - onset < 0.034)
}
for (const [kind, n] of [
  ['sip', 2],
  ['settle', 1],
  ['draw', 1],
  ['slip', 1],
  ['peel', 1],
  ['clutch', 2],
  ['shortGasp', 1],
  ['caughtBreath', 1],
  ['rub', 2],
  ['linen', 4],
  ['iron', 2],
  ['snap', 2],
  ['gulp', 1],
  ['swallow', 1],
  ['dive', 1],
  ['slosh', 1],
  ['drip', 1],
  ['plunge', 1],
  ['retch', heaves.length],
  ['pour', heaves.length],
]) {
  assert.equal(sounds.filter((s) => s.kind === kind).length, 2 * n, kind)
}
// Both sides of the lip and the last filament make their own blue
// ripples. Use the animated vertex, including lateral drift, as the oracle.
assert.equal(flow.film.length, 3)
for (const hit of flow.film) {
  frame(hit.t - 0.005)
  assert(film.getY(hit.vertex) > waterline)
  frame(hit.t)
  const contact = new T.Vector3().fromBufferAttribute(film, hit.vertex)
  const poolHit = new T.Vector3(hit.x, waterline, hit.z)
  assert(contact.distanceTo(poolHit) < 1e-5)
  const blue = waves.value.slice(pool.material.uniforms.filmStart.value, waveCount.value)
  assert(blue.some((v) => Math.hypot(v.x - hit.x, v.y - hit.z, v.z) < 1e-6))
  if (hit.sound) {
    const cue = sounds.find((s) => s.kind === hit.sound)
    assert(Math.abs(cue.seconds - hit.t) < 0.034)
    assert(poolHit.add(origin).distanceTo(cue) < 1e-6)
  }
  frame(hit.t + 0.005)
  assert(film.getY(hit.vertex) < waterline)
}
// Check the acoustic path against the same particle's ballistic path.
for (const kind of ['retch', 'pour', 'plunge', 'dive']) {
  const paths = kind === 'plunge' ? [plunges[0]] : kind === 'dive' ? [plunges[4]] : flow.sounds
  const events = sounds.filter((sound) => sound.kind === kind)
  for (const [i, event] of events.entries()) {
    const hit = paths[i % paths.length]
    const at = kind === 'retch' ? hit.s : hit.t
    const point = kind === 'retch' ? mouthAt(at, face) : new T.Vector3(hit.x, waterline, hit.z)
    point.add(origin)
    assert(Math.abs((event.seconds % period) - at) < 0.034, kind)
    assert(point.distanceTo(event) < 1e-7, kind)
  }
}
for (const event of sounds) {
  if (!['swallow', 'gulp'].includes(event.kind)) continue
  const time = event.kind === 'gulp' ? 8.64 : 15.38
  assert(Math.abs((event.seconds % period) - time) < 0.034)
  assert(event.y > 10 && event.x < origin.x - 1.5 && Math.abs(event.z - origin.z - 0.209) < 1e-5)
}
for (const hit of sounds) {
  if (hit.kind === 'settle' || hit.kind === 'draw') {
    assert(Math.abs(hit.y - origin.y - 6.29) < 1e-6)
    const at = hit.kind === 'settle' ? 23.47 : 26.51
    assert(Math.abs((hit.seconds % period) - at) < 0.034)
  }
  if (hit.kind === 'slip' || hit.kind === 'peel') {
    const t = hit.seconds % period
    const at = hit.kind === 'slip' ? 13.7 : detach
    assert(Math.abs(t - at) < 0.034)
    assert(Math.abs(hit.y - origin.y - (hit.kind === 'slip' ? hem - 0.28 : 6.29)) < 1e-5)
  }
  if (hit.kind === 'linen') {
    assert(Math.abs(hit.y - origin.y - 3.3) < 0.02 && Math.abs(hit.x - origin.x + 3.836) < 0.05)
    assert(
      [...catches, plunges[0].t, plunges[4].t].some(
        (at) => Math.abs((hit.seconds % period) - at - 1.157) < 0.034
      )
    )
  }
  if (hit.kind === 'rub') assert(Math.abs(hit.y - origin.y - 9.132) < 1e-5 && hit.z > origin.z + 1.7)
  if (hit.kind === 'shortGasp' || hit.kind === 'caughtBreath') {
    const at = hit.kind === 'shortGasp' ? catches[0] + 0.107 : catches[1] + 0.196
    assert(Math.abs((hit.seconds % period) - at) < 0.034)
    assert(hit.y > origin.y + 8 && hit.y < origin.y + 10.5 && hit.x < origin.x - 1)
  }
  if (hit.kind === 'clutch') {
    assert(hit.x < origin.x - 3 && hit.y < origin.y + 9.4 && hit.y > origin.y + 8.2)
  }
  if (hit.kind === 'iron') assert(hit.y > origin.y + 10.9)
  if (hit.kind === 'snap') assert(hit.x < origin.x - 2.3)
}
w.chime = w.pitSound = undefined
assert.equal(flow.wakes.length, 2)
for (const wake of flow.wakes) {
  frame(wake.t + 0.14)
  const ring = waves.value
    .slice(0, waveCount.value)
    .find((v) => Math.hypot(v.x - wake.x, v.y - wake.z) < 0.001)
  assert(ring && Math.abs(ring.z - 0.14) < 1e-6 && ring.w < 0.15)
  const breath = sounds.find((s) => s.kind === 'sip' && Math.abs(s.seconds - wake.t) < 0.034)
  assert(breath && Math.hypot(breath.x - origin.x - wake.x, breath.z - origin.z - wake.z) < 0.23)
}
for (const f of flights) {
  frame(f.t)
  const coin = coins[f.k]
  assert(coin.visible)
  const flat = Math.abs(new T.Vector3(0, 1, 0).applyQuaternion(coin.quaternion).y)
  assert(Math.abs(f.flat - flat) < 1e-7)
  assert(Math.abs(f.force - (0.23 + 0.19 * flat)) < 1e-7)
}
// The underwater image takes its centre and normal from the same mesh,
// then travels on after the opaque water has covered the rim.
for (const f of flights) {
  const { ducats, normalsBelow, stampBelow } = pool.material.uniforms
  const slot = f.k + 4
  let lastDepth = 0
  for (const dt of [0, 0.045, 0.13, 0.31, 0.65]) {
    frame(f.t + dt)
    const coin = coins[f.k]
    const image = ducats.value[slot]
    const expected = ducatAt(f.t + dt, f)
    const at = new T.Vector3(image.x, image.y, image.z).add(pool.position)
    assert.equal(image.w, 0.067)
    assert(coin.position.distanceTo(at) < 1e-6)
    assert(
      new T.Vector3(0, 1, 0).applyQuaternion(coin.quaternion).distanceTo(normalsBelow.value[slot]) < 1e-6
    )
    assert(
      new T.Vector3(1, 0, 0).applyQuaternion(coin.quaternion).distanceTo(stampBelow.value[slot]) < 1e-6
    )
    assert(Math.abs(image.y - (expected.y - waterline)) < 1e-6)
    if (dt > 0) assert(image.y < lastDepth)
    lastDepth = image.y
    if (dt >= 0.31) assert(!coin.visible)
  }
  assert(lastDepth < -0.57)
  frame(f.t + 0.75)
  assert.equal(ducats.value[slot].w, 0)
}
for (const sound of calls) {
  frame(sound.cue[1])
  assert(sound.bone.determinant() > 0.9, 'Audible hidden source ' + sound.name)
  assert(locate(sound, atLip).distanceTo(head.position) < sound.range)
}
// Compare actual wing joints across the wrap separately from the held
// tableau. At zero the five bind poses reproduce the painted fan.
const wingPose = (t) => {
  frame(t)
  return principal.b.slice(1, 16).flatMap((m) => m.elements)
}
const painted = wingPose(0)
for (const flier of flight) assert(flier.p.distanceTo(flier.point) < 1e-7)
for (const instant of [period - 1e-6, period + 1e-6]) same(wingPose(instant), painted)
const inFlight = wingPose(0.57)
assert(inFlight.some((v, i) => Math.abs(v - painted[i]) > 0.4))
same(wingPose(period + 0.57), inFlight)
for (const [i, bird] of flock.entries()) {
  for (const release of [bird.at, bird.firstAt]) {
    frame(release)
    const departure = originAt(new T.Vector3(), principal.b)
    assert(departure.distanceTo(flight[i].p) < 0.0001)
    frame(release === bird.at ? release + 0.4 : period + 0.8)
    assert(flight[i].p.x < departure.x - 1)
  }
}
for (const grab of [11.235, 23.21]) {
  let previous = Infinity
  for (let j = 24; j >= 0; j--) {
    frame(grab - j / 80)
    const thigh = new T.Vector3(-2.523, -0.336, 0.384)
      .applyMatrix4(principal.b[23])
      .applyMatrix4(head.matrixWorld)
    const palm = new T.Vector3(...contactPad)
      .applyMatrix4(w.judgement.arm)
      .applyMatrix4(chair.matrixWorld)
    const gap = thigh.distanceTo(palm)
    assert(gap < previous && thigh.x < head.position.x - 2.5)
    if (j === 0) assert(gap < 0.02)
    previous = gap
  }
}
// Sample the actual skinned soles where each splash starts.
for (const [k, hit] of plunges.slice(0, 2).entries()) {
  const { position, joints: weights } = lower.geometry.attributes
  const point = new T.Vector3(),
    tip = new T.Vector3()
  const ids = []
  for (let i = 0; i < position.count; i++) {
    if (weights.getY(i) === 14 + k && position.getY(i) < 1.29) ids.push(i)
  }
  assert(ids.length)
  for (const offset of [-0.01, 0, 0.01]) {
    frame(hit.t + offset)
    tip.y = Infinity
    const bone = joints(lower)[14 + k]
    for (const i of ids) {
      point.fromBufferAttribute(position, i).applyMatrix4(bone).applyMatrix4(lower.matrix).sub(origin)
      if (point.y < tip.y) tip.copy(point)
    }
    const height = tip.y - waterline
    if (offset === 0) {
      assert(Math.abs(height) < 0.002, 'splash out of phase with foot')
      assert(Math.hypot(tip.x - hit.x, tip.z - hit.z) < 0.006, 'splash missed the leading toe')
    } else assert(height * Math.sign(offset) < -0.009, 'foot should cross the waterline')
  }
}
// The second body enters upside down. Check the blended skin against
// the actual point of impact, not just the offset of the root node.
{
  const hit = plunges[4]
  frame(hit.t)
  const { position, joints: weights } = upper.geometry.attributes
  const q = new T.Vector3(),
    r = new T.Vector3()
  let gap = Infinity,
    lowest = Infinity
  for (let i = 0; i < position.count; i++) {
    q.fromBufferAttribute(position, i)
    r.copy(q).applyMatrix4(joints(upper)[weights.getY(i)])
    q.applyMatrix4(joints(upper)[weights.getX(i)])
      .lerp(r, weights.getZ(i) / 255)
      .applyMatrix4(upper.matrix)
      .sub(origin)
    lowest = Math.min(lowest, q.y)
    gap = Math.min(gap, Math.hypot(q.x - hit.x, q.y - waterline, q.z - hit.z))
  }
  assert(gap < 0.025 && Math.abs(lowest - waterline) < 0.025, 'splash missed the hand')
}
for (const { s, p, vy, life } of flow.tracks) {
  assert(life > 0)
  if (vy < 0) assert(mouthAt(s, face).distanceTo(p) < 1e-6)
}
// Probe the back in its own frame. Its surface and the five fingers
// inherit the same rigid motion, while the elbow stays with the helper.
const back = new T.Mesh(right.geometry.clone(), new T.MeshBasicMaterial({ side: T.DoubleSide }))
const pos = back.geometry.attributes.position
const index = back.geometry.index.array
const dorsal = []
for (let i = 0; i < index.length; i += 3) {
  const j = index[i]
  if (pos.getY(j) > 1.24 && pos.getX(j) > 1.49 && pos.getX(j) < 2.34)
    dorsal.push(j, index[i + 1], index[i + 2])
}
back.geometry.setIndex(dorsal)
const ray = new T.Raycaster()
const pads = [0, 1, 2, 3, 4].map(() => Infinity)
const hand = hood.geometry.attributes
const down = new T.Vector3(0, -1, 0)
const point = new T.Vector3()
for (let i = 0; i < hand.position.count; i++) {
  if (hand.joints.getX(i) !== 14) continue
  point.fromBufferAttribute(hand.position, i)
  if (point.x < 1.55 || point.x > 1.93) continue
  const y = point.y
  ray.set(point.setY(2), down)
  const hit = ray.intersectObject(back, false)[0]
  if (!hit) continue
  const finger = point.z < -0.187 ? 4 : Math.max(0, Math.min(3, Math.round((point.z + 0.164) / 0.036)))
  pads[finger] = Math.min(pads[finger], y - hit.point.y)
}
console.log(
  'Finger pad gaps, mm',
  pads.map((g) => Math.round(g * 1000))
)
assert(pads.every((g) => g >= 0 && g < 0.009))
back.geometry.dispose()
back.material.dispose()
// Follow each falling figure into the palm, then the two separate
// impacts below. A full blink must not pull the inner rim sideways.
const eye = principal.b[20]
for (const [i, t] of catches.entries()) {
  frame(t - (i ? 1.1 : 0.46))
  assert(eye.elements[12] < -0.04 && eye.elements[13] > 0.015)
  frame(t)
  assert(eye.elements[12] < -0.04 && eye.elements[13] < -0.015)
}
for (const hit of [plunges[0], plunges[4]]) {
  frame(hit.t)
  assert(eye.elements[13] < -0.041 && eye.elements[12] > 0.01)
}
frame(23.5)
assert(eye.elements[5] < 0.02 && Math.abs(eye.elements[12]) < 0.001)
const middle = frame(11.58)
frame(25)
same(frame(11.58), middle)
w.motion = 'still'
frame(0)
assert(jet.count > 14 && coins.every((o) => o.visible))
assert.equal(lower.position.y, reference)
assert.equal(head.rotation.z, 0)
assert(eye.equals(new T.Matrix4()))
console.log(
  'Two 32-second cycles, eight-second hold with two continuous flights, still frame,',
  hits.length,
  'coin impacts,',
  sounds.length,
  'pit cues, flying calls, handoffs and both prisoners and three film contacts OK'
)
