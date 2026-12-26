import { clearHead, plantHoof } from './footing.js'
import * as T from 'three'
import { TAU, clamp } from '../paint.js'
import { attach, assign, pulse, blink, drift, random, pivot } from './rig.js'
const focus = new T.Vector3(),
  inverse = new T.Matrix4()
export function animateModel(m, update, spec) {
  m.beforeMerge = () => assign(m, 0, 0)
  m.onPlace = (o) => {
    o.material = update === elephantMotion ? m.world.tableau : m.world.coat
    o.actor = attach(m.world, o, update, spec)
  }
}
export function alert(a, t, eye) {
  const gaze = pulse(t - (a.noticedAt ?? -99), 0, 0.388, 1.535, 2.237)
  const {
    beast: { reach, eye: y },
  } = a
  focus.copy(eye).applyMatrix4(inverse.copy(a.o.matrixWorld).invert())
  const angle = Math.atan2(-focus.z, focus.x - reach)
  return gaze * clamp(angle, -0.83, 0.83) * (1 - T.MathUtils.smoothstep(Math.abs(angle), 1.91, 2.48))
}
export function animalMotion(a, t, eye) {
  const {
    id,
    phase,
    b,
    beast: { h, reach, eye: y, kind, feet },
    pace,
  } = a
  const small = kind === 'dog' || kind === 'cat'
  const sniff = drift(t, id, 7, 3.421)
  const cycle = 12.4 + random(id, 13) * 5.42
  const u = (t + random(id, 3) * cycle) % cycle
  const glance = pace ? 0 : alert(a, t, eye)
  const eat =
    pace || a.stride || a.fixed ? 0 : pulse(u, 1.384, 3.082, 5.273, 6.632) * (1 - Math.abs(glance))
  // One animal pricks its ears, then its companion turns in response.
  const response = a.companion ? pulse((t + a.delay) % 15, 7, 7.726, 9.29, 10.3) : 0
  const look = glance + 0.332 * drift(t, id, 12, 3.13, 0.295) + response * (a.response ?? 0)
  const nod = 0.157 * sniff - eat * (small ? 0.718 : kind === 'boar' ? 0.49 : 1.046)
  const step = a.stride?.angle ?? (pace ? (a.rideTime ?? t) * pace + phase : 0)
  const gait = a.stride?.weight ?? a.gaitWeight ?? (pace ? 1 : 0)
  const breath = Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const toss = 0.035 * Math.sin(step * 2 + 0.81) * gait
  const spring = 0.034 * gait * Math.cos(step * 2) + 0.013 * breath
  pivot(b[1], b[0], [0, h, 0], 0.024 * sniff, 0, -0.029 * eat, 0, spring, 0)
  pivot(b[2], b[1], [0.528, h + 0.093, 0], 0, 0.417 * look, nod * 0.681 + toss)
  pivot(
    b[3],
    b[2],
    [0.89, h + 0.493 * (y - h), 0],
    0.049 * sniff,
    0.24 * look,
    nod * 0.337 - 0.039 * breath
  )
  pivot(
    b[4],
    b[3],
    [reach - 0.126, y - 0.049, 0],
    0.123 * drift(t, id, 28, 2.71),
    look * 0.463,
    nod * 0.209 - 0.137 * eat - 0.049 * sniff + 0.731 * toss
  )
  // Unfold the neck as the snout approaches the bank. Distribute the
  // reach from the withers through the neck instead of detaching the jaw.
  if (eat > 0) {
    const muzzle = focus
      .set(reach + (small ? 0.37 : kind === 'stag' ? 0.423 : 0.586), y - 0.289, 0)
      .applyMatrix4(b[4])
    const descent =
      clamp(muzzle.y - 0.101 - Math.max(0, -a.o.position.y / a.o.scale.y), 0, 0.582) * eat ** 2
    for (let i = 1; i <= 4; i++) b[i].elements[13] -= descent * [0, 0.161, 0.412, 0.866, 1][i]
  }
  const chewing = pulse(u, 3.251, 4.831, 7.33, 9.321)
  pivot(
    b[5],
    b[4],
    [reach + 0.087, y - 0.172, 0],
    0,
    0,
    -0.067 * (0.5 + 0.5 * Math.cos(9.7 * t + phase)) * (chewing + eat * 0.671)
  )
  const close = blink(t, id + 33)
  for (const d of [-1, 1]) {
    const twitch = pulse((t + phase + d * 0.27) % (4.17 + d * 0.73), 0.1, 0.177, 0.281, 0.58)
    const listen = drift(t, id, 9 + d, 1.691, 0.226)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.091, y + 0.116, d * 0.135],
      d * (0.176 * listen + 0.434 * twitch),
      0.369 * listen + 0.4 * response,
      0.106 * sniff + 0.311 * twitch
    )
    const blinkY =
      y + (kind === 'boar' ? 0.041 : kind === 'cat' ? 0.019 : kind === 'stag' ? 0.008 : 0.003)
    const g = b[d < 0 ? 8 : 9]
    g.makeScale(1, 1 - 0.94 * close, 1)
      .setPosition(0.007 * look, blinkY * 0.94 * close, -d * 0.012 * close)
      .premultiply(b[4])
  }
  const swish = kind === 'dog' ? 1 : pulse((t + phase) % 6.179, 1.106, 1.793, 3.118, 4.946)
  const wag = (0.121 + 0.641 * swish) * Math.sin(t * (kind === 'dog' ? 6.79 : 2.89) + phase)
  pivot(b[10], b[1], [-0.961, h + 0.239, 0], 0, 0.42 * wag, 0.111 * sniff)
  pivot(b[11], b[10], [-1.261, h - 0.12, 0], 0.481 * wag, 0.66 * wag, 0.112 * Math.sin(t * 1.7))
  clearHead(a)
  for (const foot of feet) {
    const { i, hind, d, x, z } = foot
    // Diagonal trot. Backward travel of the planted hoof is matched
    // to the track speed. Flexion peaks halfway through the swing.
    const f = (step / TAU + (hind === d > 0 ? 0.5 : 0) + 8) % 1
    const swing = clamp((f - 0.53) / 0.47),
      lift = Math.sin(Math.PI * swing) ** 2
    const stride = a.stride?.length ?? a.length ?? 0.846
    const dx = stride * (f < 0.53 ? 0.5 - f / 0.53 : T.MathUtils.smootherstep(swing, 0, 1) - 0.5) * gait
    const stamp = pace || a.stride ? 0 : pulse(u, 7.49, 7.92, 8.181, 8.63) * (d === 1 && !hind ? 1 : 0)
    const up = ((lift * gait + 0.592 * stamp) * 0.264 * h) / 1.29
    const flex = up * (hind ? -1 : 1)
    pivot(b[i], b[1], [x, h * 0.96, z], 0, 0, dx * 0.61 + 0.728 * flex)
    pivot(
      b[i + 1],
      b[0],
      [x, h * 0.39, z],
      0,
      0,
      0.64 * dx - 0.971 * flex,
      dx * 0.612 + flex * 0.673,
      up * 0.628,
      0
    )
    plantHoof(a, foot, dx, up)
  }
}
export function birdMotion(a, t, eye) {
  const {
    id,
    phase,
    b,
    beast: { reach, eye: y },
  } = a
  const u = (t + phase) % (5.71 + 1.87 * random(id))
  const peck = pulse(u, 1, 1.406, 1.51, 1.872) + 0.74 * pulse(u, 1.872, 2.174, 2.221, 2.569)
  const tilt = drift(t, id, 4, 1.282, 0.169)
  const seek = drift(t, id, 3, 1.456, 0.149) + alert(a, t, eye)
  const flutter = pulse(u, 3.367, 3.661, 4.13, 4.741)
  pivot(b[1], b[0], [0, 0.583, 0], 0, 0.117 * seek, -peck * 0.286, 0, 0.011 * Math.sin(t * 3 + phase), 0)
  pivot(b[2], b[1], [0.287, 0.676, 0], 0.057 * tilt, 0.234 * seek, -0.783 * peck + 0.167 * tilt)
  pivot(
    b[3],
    b[2],
    [reach - 0.093, y - 0.083, 0],
    0.293 * tilt,
    0.612 * seek,
    -0.277 * peck + 0.113 * tilt
  )
  for (const d of [-1, 1]) {
    // The folded wing opens away from the breast. The long flight
    // feathers reach full extension a fraction after the shoulder.
    const beat = 14.28 * t + phase + d * 0.06
    const settle = 0.048 + 0.041 * Math.sin(t * 2.053 + phase)
    const fan = settle + flutter * (0.541 + 0.361 * Math.sin(beat))
    const root = d < 0 ? 4 : 5
    pivot(b[root], b[1], [0.236, 0.754, d * 0.165], -d * fan * 0.318, d * fan * 0.64, -0.376 * fan)
    pivot(
      b[d < 0 ? 7 : 8],
      b[root],
      [-0.204, 0.694, d * 0.236],
      0,
      d * flutter * (0.134 + 0.19 * Math.sin(beat - 0.872)),
      0.041 * fan
    )
    // The large shore bird is painted with the primaries already raised.
    pivot(
      b[d < 0 ? 9 : 10],
      b[1],
      [0.18, 0.74, 0],
      d * (0.051 * Math.cos(2 * t + phase) - 0.36 * fan),
      -d * 0.151 * fan,
      0
    )
  }
  const shut = blink(t, id)
  b[6]
    .makeScale(1, 1 - 0.937 * shut, 1)
    .setPosition(0, (y + 0.039) * 0.937 * shut, 0)
    .premultiply(b[3])
  clearHead(a)
}
export function elephantMotion(a, t, eye) {
  const {
    b,
    id,
    beast: { trunk },
  } = a
  const turn = 0.26 * drift(t, id, 42, 6.1) + 0.318 * alert(a, t, eye)
  const u = t % 15.267,
    curl = pulse(u, 1.804, 5.1, 7.375, 10.31)
  pivot(b[1], b[0], [0, 2.2, 0], 0, 0, 0, 0, 0.039 * Math.sin(t * 1.061), 0)
  pivot(b[2], b[1], [1.281, 2.829, 0], 0.068 * drift(t, id, 23, 6), turn, -0.08 + 0.131 * curl)
  for (const d of [-1, 1]) {
    const fan = pulse((t + 0.067 * d) % 7.19, 0.221, 0.998, 2.85, 3.71)
    pivot(
      b[d < 0 ? 3 : 4],
      b[2],
      [1.743, 3.119, 0.993 * d],
      0.187 * fan * d,
      d * fan * (0.318 + 0.301 * Math.sin(4.173 * t + d * 0.21)),
      0.043 * fan
    )
  }
  const close = blink(t * 0.7, id)
  b[5]
    .makeScale(1, 1 - 0.89 * close, 1)
    .setPosition(0, 3.118 * 0.89 * close, 0)
    .premultiply(b[2])
  for (let j = 0; j < trunk.length; j++) {
    const f = j / trunk.length
    pivot(
      b[6 + j],
      b[j === 0 ? 2 : 5 + j],
      trunk[j],
      0.044 * Math.sin(t * 1.6 - f * 3.7),
      0.033 * Math.sin(t * 1.34 - f * 2),
      0.054 * Math.sin(t * 1.742 - f * 4.25) + curl * (f < 0.52 ? 0.154 : 0.218)
    )
  }
  pivot(b[23], b[1], [-1.92, 2.776, 0], 0.398 * Math.sin(t * 1.8), 0, 0.12 * Math.cos(t * 1.315))
}
