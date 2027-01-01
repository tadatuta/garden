import { cueSpeed } from './events.js'
import { clamp, color, TAU } from '../paint.js'
import { calls } from './calls.js'
import { Model } from './art.js'
import { bind, pivot, blink, random } from './rig.js'
import { sweep } from './sculpt.js'
import { terrainY } from './grove.js'
import { Vector3, MathUtils } from 'three'
import { X, Z } from './map.js'
import { alert, animateModel } from './wildlife.js'

const { sin, cos } = Math
// A narrow wedge of dark hide, a longer head than a domestic piglet,
// and the ridge of silver bristles visible against the green hill.
export function piglet(w, [u, v, size, yaw], part) {
  const m = new Model(w, u, v, part.name)
  const brown = color(part.coat),
    streak = color(part.light)
  function hide(x, y, z) {
    const scratch = sin(157 * x - 72 * y + 2.1 * sin(z * 38))
    return brown
      .clone()
      .lerp(streak, clamp(part.fur(x, y, z) + 0.032 * scratch))
      .multiplyScalar(0.78 + 0.49 * clamp(2.1 * y))
  }
  const r = part.barrel,
    tip = 0.316 + 0.219 * part.snout
  const back = [
    [-0.409, 0.342, 0.011, 0.019],
    [-0.379, 0.334, 0.094, 0.087],
    [-0.317, 0.339, 0.146, 0.129],
    [-0.245, 0.362, 0.172, 0.158],
    [-0.16, 0.367, 0.178, 0.164],
    [-0.068, 0.356, 0.176, 0.16],
    [0.04, 0.341, 0.169, 0.151],
    [0.135, 0.334, 0.156, 0.147],
    [0.196, 0.346, 0.148, 0.137],
    [0.256, 0.349, 0.139, 0.127],
    [0.303, 0.342, 0.115, 0.117],
    [0.351, 0.318, 0.093, 0.09],
    [0.397, 0.291, 0.071, 0.078],
    [tip - 0.051, 0.259, 0.052, 0.067],
    [tip - 0.006, 0.256, 0.046, 0.054],
    [tip, 0.256, 0.009, 0.014],
  ]
  const flesh = sweep(
    m,
    back.map(([x, y, h, d]) => [x, y, 0, h, d * (x < 0.2 ? r : 1)]),
    hide,
    w.cpu ? 16 : 24
  )
  bind(flesh, 1, 4, (x) => clamp((x - 0.087) * 5.6))
  // The knees carry a little weight as the flanks rise. Contact patches
  // are in the rest frame, including the split toes on the downhill side.
  for (const side of [-1, 1])
    for (const hind of [false, true]) {
      const x = hind ? -0.247 : 0.158,
        z = side * (hind ? 0.094 : 0.086)
      const step = 0.023 * side * (hind ? -1 : 1)
      const hoof = x + step
      const shank = sweep(
        m,
        [
          [x, 0.372, z, 0.064, 0.057],
          [x, 0.306, z, 0.079, 0.071],
          [x + (hind ? 0.037 : 0.014), 0.238, z, 0.067, 0.055],
          [x + (hind ? 0.019 : 0.004), 0.187, z, 0.052, 0.044],
          [hoof + (hind ? -0.031 : 0.006), 0.129, z, 0.035, 0.034],
          [hoof - 0.018, 0.085, z, 0.025, 0.024],
          [hoof, 0.039, z, 0.019, 0.023],
          [hoof + 0.008, 0.021, z, 0.02, 0.022],
        ],
        hide,
        10
      )
      bind(shank, 0, 1, (_, y) => clamp((y - 0.095) * 4.7))
      for (const toe of [-1, 1]) {
        const d = z + 0.012 * toe
        m.oval([hoof + 0.016, 0.022, d], [0.032, 0.022, 0.013], 0x30251e, [0.0, -toe * 0.115, -0.14], 8)
      }
    }
  // A dense crest broken up into uneven, tapered tufts along the spine.
  for (let i = 0; i < (w.cpu ? 23 : 41); i++) {
    const x = -0.324 + 0.551 * random(i + u, 14),
      z = 0.119 * (random(i + v, 7) - 0.5)
    const y = 0.536 - 0.59 * (x + 0.122) ** 2 - 0.18 * Math.abs(z)
    const pale = part.fur(x, y, z)
    const length = 0.043 + 0.062 * random(i, u)
    const bristle = m.curl(
      [
        [x + 0.02, y - 0.048, z],
        [x, y - 0.012, z],
        [x - length * 0.51, y + 0.019, z * 1.25],
        [x - length, y + length * 0.49, z * 1.36],
      ],
      [0.007, 0.006, 0.003, 0.0003],
      brown.clone().lerp(streak, clamp(0.12 + 0.62 * pale + 0.25 * random(i, v))),
      5,
      3
    )
    bind(bristle, 1, 4, (xx) => clamp((xx - 0.087) * 5.6))
  }
  const jaw = m.oval([0.401, 0.221, 0], [0.093, 0.026, 0.058], hide, [0, 0, -0.051], 12)
  bind(jaw, 5)
  bind(m.oval([tip, 0.256, 0], [0.021, 0.049, 0.056], 0x594036, [0, 0, -0.27], 12), 4)
  for (const d of [-1, 1]) {
    bind(
      m.oval([tip + 0.019, 0.261, 0.021 * d], [0.004, 0.014, 0.009], 0x211d17, [0, 0.3 * d, -0.27], 8),
      4
    )
    const lid = d < 0 ? 8 : 9
    bind(m.oval([0.342, 0.347, 0.095 * d], [0.023, 0.017, 0.012], 0x241910, [0, 0.42 * d, 0.16], 10), lid)
    bind(m.oval([0.349, 0.353, 0.105 * d], [0.004, 0.004, 0.004], 0xffefcb, [], 6), lid)
    const ear = sweep(
      m,
      [
        [0.229, 0.417, 0.063 * d, 0.036, 0.032],
        [0.217, 0.446, 0.077 * d, 0.052, 0.028],
        [0.203, 0.462 + 0.034 * part.ear, 0.093 * d, 0.036, 0.018],
        [0.188, 0.478 + 0.069 * part.ear, 0.112 * d, 0.004, 0.003],
      ],
      (x, y, z) => hide(x, y, z).lerp(color(0x906256), 0.51 * clamp((x - 0.205) * 36)),
      10
    )
    bind(ear, d < 0 ? 6 : 7)
  }
  const loop = Array.from({ length: 25 }, (_, i) => {
    const f = i / 24,
      angle = TAU * f * part.curl
    return [
      -0.354 - 0.139 * f - 0.038 * sin(angle),
      0.379 + 0.049 * f + 0.042 * (1 - cos(angle)),
      0.014 + 0.055 * f,
    ]
  })
  bind(m.curl(loop, [0.017, 0.012, 0.008, 0.004], part.coat, 32, 5), 10)
  const beast = {
    kind: 'piglet',
    reach: 0.34,
    eye: 0.347,
    voice: part.voice,
    voiceCue: [29.4, part.at],
    voicePoint: [tip, 0.247, 0],
    voiceJoint: 4,
  }
  animateModel(
    m,
    (a, t, eye) => {
      const { b, id } = a
      const g = part.gesture(t, alert(a, t, eye))
      const cycle = Math.floor((t - part.at) / 29.4)
      const dt = t - part.at - cycle * 29.4
      const env = calls[part.voice[0]].samples
      const frame = dt * part.voice[4] * cueSpeed(id, cycle) * 20
      const i = Math.floor(frame)
      const grunt =
        cycle % 3 === 1 || !env ? 0 : (env[i] ?? 0) * (i + 1 - frame) + (env[i + 1] ?? 0) * (frame - i)
      const breathing = 0.005 * sin(3.5 * t + u)
      pivot(b[1], b[0], [0, 0.3, 0], 0, 0.035 * g.turn, -0.018 * g.nod, 0, breathing)
      pivot(b[4], b[1], [0.161, 0.351, 0], 0, g.turn, g.nod)
      pivot(b[5], b[4], [0.324, 0.23, 0], 0, 0, -0.25 * Math.max(grunt, g.open))
      const close = blink(t, id)
      for (const d of [-1, 1]) {
        pivot(
          b[d < 0 ? 6 : 7],
          b[4],
          [0.225, 0.421, 0.064 * d],
          g.ears * d,
          d * g.ears * 0.42,
          -0.21 * g.ears
        )
        b[d < 0 ? 8 : 9]
          .makeScale(1, 1 - 0.93 * close, 1)
          .setPosition(0, 0.347 * 0.93 * close, 0)
          .premultiply(b[4])
      }
      pivot(b[10], b[1], loop[0], g.tail * 0.19, g.tail, 0.13 * g.tail)
    },
    { beast }
  )
  const floor = terrainY(w.ground, X(u), Z(v))
  const o = m.place(size, yaw, 0.46, floor)
  // Align the back with the incline so the snout can still dip. Then
  // fit the split toes along the local vertical, fading at the hocks.
  const probe = new Vector3()
  function altitude(x, z) {
    probe.set(x, 0, z).applyMatrix4(o.matrixWorld)
    return terrainY(w.ground, probe.x, probe.z)
  }
  o.updateWorldMatrix(true, false)
  const grade = Math.atan2(altitude(0.42, 0) - altitude(-0.42, 0), 0.84 * size)
  const cross = Math.atan2(altitude(0, -0.16) - altitude(0, 0.16), 0.32 * size)
  o.rotation.set(cross, yaw, grade, 'YXZ')
  o.updateWorldMatrix(true, false)
  const p = o.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    if (y > 0.18) continue
    const x = p.getX(i),
      z = p.getZ(i)
    let root = 0
    for (let k = 0; k < 5; k++) {
      probe.set(x, root, z).applyMatrix4(o.matrixWorld)
      root += (terrainY(w.ground, probe.x, probe.z) - probe.y) / o.matrixWorld.elements[5]
    }
    p.setY(i, y + root * (1 - MathUtils.smoothstep(y, 0.06, 0.18)))
  }
  o.geometry.computeVertexNormals()
  return o.actor
}
