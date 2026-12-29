// Bank study after the ochre back at (1547,252). The ford is farther
// downhill in the walk. Aim the open hand towards the waterline without
// pulling the feet off the bank or making the fingertips touch water.
import { cueCycle, cueOffset, cueSpeed } from '../events.js'
import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { cuts } from '../../foley.js'
import { color, fb } from '../../paint.js'
import { waterY } from '../cycle.js'
import { terrainY } from '../grove.js'
import { X, Z } from '../map.js'
import { setHair } from '../procession/portrait.js'
import { pulse } from '../rig.js'

const profile = {
  name: 'Седой у омута',
  build: [0.81, -0.54, 0.09, -0.48],
  face: [-0.39, -0.61, 0.76, 0.58, 0.51, 0.84, -0.31, 0.29],
  tones: [0.71, -0.42, 0.37, 0.62, 0.35],
  look: -0.37,
  pitch: 0.88,
  brace: 0.46,
  voice: 'sigh',
  rate: 0.79,
  breath: 5.12,
}

export default profile

const { clamp, lerp, smoothstep } = MathUtils
const falloff = (x, y, a, b) => Math.exp(-((x / a) ** 2) - (y / b) ** 2)
const warm = color(0xa57553)
const pale = color(0xc8a888)
const shadow = color(0x725542)
const flush = color(0x975c4c)
const ash = color(0x685d50)
const iron = color(0x4f4941)
const silver = color(0xc0bbb0)
const [, duration, contour] = cuts.sigh
// The playback fades its first and last samples. The same curve drives the jaw.
const voice = contour.map((level, i) =>
  i === 0 ? 0 : level * clamp((duration - i / 20) / (0.18 * profile.rate), 0, 1)
)

function head(p, tone, grey, bone) {
  const { x, y, z } = p
  const side = Math.abs(x)
  const forward = smoothstep(z, 0.25, 0.68)
  const grain = fb(29 * x + 3 * z, 24 * y + 6 * x)
  const brow = forward * falloff(side - 0.27, y - 0.118 + x * 0.08, 0.21, 0.094)
  const orbit = forward * falloff(side - 0.305, y + 0.081 + x * 0.08, 0.17, 0.078)
  const cheek = forward * falloff(side - 0.404, y + 0.155 - x * 0.13, 0.135, 0.093)
  const hollow = forward * falloff(side - 0.405, y + 0.368 + x * 0.061, 0.113, 0.173)
  const nose = forward * falloff(x + 0.039 * (y + 0.24), y + 0.169, 0.09, 0.253)
  const cheekFold = forward * falloff(side - 0.202 + 0.37 * (y + 0.38), y + 0.385, 0.049, 0.138)
  const rim = forward * falloff(side - 0.316, y + 0.134 + 0.14 * x, 0.15, 0.031)
  const jaw = forward * falloff(side - 0.432 + 0.29 * (y + 0.58), y + 0.58, 0.095, 0.116)
  const chin = forward * falloff(x, y + 0.66, 0.24, 0.104)
  const skin = bone === 3 || bone === 7 || bone === 8 || bone === 9 || bone === 10 || bone === 11
  if (skin) {
    p.z += 0.028 * brow + 0.042 * cheek - 0.024 * hollow + 0.025 * nose - 0.014 * cheekFold + 0.021 * chin
    const ridgeY = y - 0.073 * (1 - x * x) + 0.041 * x
    const crease =
      forward * falloff(x - 0.036, ridgeY - 0.301, 0.395, 0.031) +
      0.64 * forward * falloff(x + 0.067, ridgeY - 0.405, 0.341, 0.026)
    const crowFoot = forward * falloff(side - 0.485, y + 0.077 + 0.61 * (side - 0.485), 0.061, 0.036)
    p.z -= 0.009 * crease + 0.008 * crowFoot
    p.z += 0.011 * rim + 0.014 * jaw
    tone
      .lerp(warm, 0.21 + 0.17 * grain)
      .lerp(pale, 0.26 * cheek + 0.12 * brow + 0.19 * nose + 0.19 * chin)
      .lerp(flush, 0.24 * cheek * grain + 0.15 * nose)
      .lerp(ash, 0.25 * orbit + 0.23 * hollow)
      .lerp(silver, 0.16 * rim + 0.1 * jaw)
      .multiplyScalar(1 - 0.21 * orbit - 0.18 * cheekFold - 0.2 * crease - 0.22 * crowFoot)
  }
  if (bone !== 3) return

  // Thinning at the two temples, with uneven tufts above the nape.
  const angle = Math.atan2(x, z + 0.097)
  const front = Math.cos(angle)
  const azimuth = Math.sin(angle)
  const radius = smoothstep(Math.hypot(x, z + 0.097), 0.14, 0.64)
  const sweep = angle + (y - 0.28) * (0.61 + 0.54 * Math.sin(angle - 0.46))
  const lock = 24 * sweep + 1.8 * Math.sin(5 * angle + 4 * y)
  const flecks = fb(58 * x + 17 * z, 50 * y + 19 * z)
  const locks = radius * (0.75 * Math.sin(lock) + 0.25 * Math.sin(1.93 * lock + flecks))
  const recession = falloff(Math.abs(angle) - 0.79, y - 0.49, 0.29, 0.35)
  const edge =
    0.32 +
    0.287 * front +
    0.16 * recession -
    0.067 * front ** 8 +
    0.033 * azimuth +
    0.016 * locks +
    0.032 * (flecks - 0.5)
  const ear = smoothstep(side, 0.591, 0.744) * (1 - smoothstep(y, 0.017, 0.258))
  const coverage = (1 - ear) * smoothstep(y - edge, -0.045, 0.051)
  const nape = (1 - smoothstep(front, -0.64, -0.08)) * falloff(x + 0.072, y - 0.236, 0.434, 0.214)
  const relief = coverage * (0.01 + 0.004 * locks + 0.031 * nape)
  p.x += relief * azimuth
  p.z += relief * front
  p.y += coverage * (0.024 * smoothstep(y, 0.48, 0.92) - 0.038 * nape)
  grey.copy(iron).lerp(silver, clamp(0.44 + 0.14 * locks + 0.31 * flecks + 0.11 * front, 0, 1))
  tone.lerp(grey, coverage)
}

function trunk(body, p, tone, c, s) {
  const { x, y, z } = p
  // Recover the changing rib angle through the bend. The pelvis has
  // none of the shoulder twist and carries the last lit plane at the hip.
  const rise = c * (y - body.pelvis) + s * z
  const turn = clamp(rise / (0.528 + x * body.dip), 0, 1)
  const h = rise - x * body.dip * turn
  const depth =
    c * z - s * (y - body.pelvis) + x * Math.sin(body.yaw * turn) + 0.022 * Math.sin(5.31 * turn)
  const back = 1 - smoothstep(depth, -0.108, -0.04)
  const front = smoothstep(depth, 0.041, 0.112)
  const side = Math.abs(x)
  const grain = fb(32 * x + 14 * depth, 33 * h + 11 * x)
  const ridge = back * falloff(x + 0.014 * Math.sin(6 * h), h - 0.343, 0.025, 0.228)
  const vertebrae = ridge * (0.52 + 0.48 * Math.cos(99 * h + 0.29))
  const blade = back * falloff(side - 0.102 - 0.31 * (h - 0.42), h - 0.445 - 0.19 * x, 0.059, 0.099)
  const hollow = back * falloff(side - 0.054, h - 0.258 - 0.12 * x, 0.03, 0.138)
  const waist = back * falloff(side - 0.069, h - 0.094, 0.036, 0.086)
  const hip = back * falloff(side - 0.116, h - 0.054 + 0.11 * x, 0.064, 0.121)
  const ribs = back * falloff(side - 0.138, h - 0.303 - 0.33 * side, 0.048, 0.089)
  const fold = front * falloff(side - 0.076, h - 0.137 + 0.17 * side, 0.079, 0.041)
  const scapula = back * falloff(side - 0.083 - 0.47 * (h - 0.422), h - 0.398 + 0.12 * x, 0.019, 0.082)
  const loin = back * falloff(side - 0.04 - 0.082 * h, h - 0.193, 0.018, 0.135)
  const crest = back * falloff(side - 0.117, h - 0.105 + 0.33 * (side - 0.117), 0.055, 0.027)
  const relief =
    -0.004 * scapula -
    0.003 * loin -
    0.004 * crest -
    0.008 * ridge -
    0.004 * vertebrae -
    0.016 * blade +
    0.009 * hollow +
    0.004 * waist -
    0.005 * hip -
    0.003 * ribs -
    0.006 * fold
  p.y -= s * relief
  p.z += c * relief
  tone
    .lerp(warm, 0.23 + 0.1 * grain)
    .lerp(pale, (0.34 * blade + 0.26 * vertebrae + 0.17 * ribs + 0.19 * hip) * (0.73 + 0.42 * grain))
    .lerp(shadow, 0.24 * hollow + 0.25 * waist + 0.24 * fold)
    .lerp(warm, (0.33 * crest + 0.27 * scapula + 0.19 * loin) * (0.83 + 0.31 * grain))
    .multiplyScalar(1 - 0.14 * hollow - 0.16 * fold + 0.08 * crest + 0.07 * scapula)
}

// Lay the narrow strokes along the ulna and extensor tendons. Follow
// the resting wrist on both sides, including the turn over the knuckles.
function forearm({ elbow, wrist, d }) {
  const origin = new Vector3(...wrist)
  const axis = origin
    .clone()
    .sub(new Vector3(...elbow))
    .normalize()
  const across = new Vector3().crossVectors(axis, new Vector3(d, 0, -0.18)).normalize()
  const back = new Vector3().crossVectors(across, axis).normalize()
  const delta = new Vector3()
  return (p, tone, grain) => {
    delta.subVectors(p, origin)
    const u = delta.dot(across),
      v = delta.dot(axis)
    const facing = smoothstep(delta.dot(back), 0.002, 0.018)
    const taper = facing * falloff(u, v - 0.032, 0.034, 0.076)
    const tendons =
      taper * (0.5 + 0.5 * Math.cos((321 * u) / (1 + 2.8 * clamp(v, -0.07, 0.09)) + 0.44 * d))
    const ulna = facing * falloff(u + 0.014 + 0.09 * v, v + 0.09, 0.011, 0.104)
    const crease = (1 - facing) * falloff(u, v + 0.006 - 0.15 * u, 0.034, 0.008)
    p.addScaledVector(back, 0.0014 * tendons + 0.0018 * ulna)
    tone
      .lerp(pale, (0.24 * tendons + 0.16 * ulna) * (0.78 + 0.43 * grain))
      .multiplyScalar(1 - 0.17 * crease + 0.085 * tendons)
  }
}

function sculpt(a) {
  const g = a.o.geometry.clone()
  const { position, joints, color: pigments } = g.attributes
  const p = new Vector3()
  const tone = warm.clone()
  const grey = iron.clone()
  const { body, b } = a
  const hands = body.arms.map(forearm)
  const c = Math.cos(body.theta)
  const s = Math.sin(body.theta)
  let afterEyes = false
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    const neck = bone === 3 && joints.getY(i) === 2
    afterEyes ||= bone === 4
    if (afterEyes && neck) continue
    p.fromBufferAttribute(position, i)
    tone.fromBufferAttribute(pigments, i)
    if (bone >= 3 && bone <= 12 && !neck) {
      p.applyMatrix4(b[29])
      head(p, tone, grey, bone)
      p.applyMatrix4(b[28])
    } else if (bone < 3 || neck) trunk(body, p, tone, c, s)
    else {
      const arm = bone < 19 || bone > 24
      const side = bone === 26 || (bone >= 16 && bone <= 18) || (bone >= 22 && bone <= 24) ? 1 : 0
      const { x, y, z } = p
      const grain = fb(36 * x + 23 * z, 32 * y - 5 * z)
      const joint = arm ? body.arms[side].elbow : body.legs[side].knee
      const hinge = falloff(y - joint[1], z - joint[2], 0.082, 0.081)
      const grime = arm
        ? 0.19 * Number(bone === 15 || bone === 18 || bone > 24)
        : 1 - smoothstep(y, 0.025, 0.16)
      tone
        .lerp(warm, 0.11 + 0.17 * grain)
        .lerp(flush, (0.24 + 0.12 * grain) * hinge)
        .lerp(ash, grime * (0.28 + 0.26 * grain))
        .multiplyScalar(1 - (0.1 + 0.14 * grain) * grime)
      if (arm) hands[side](p, tone, grain)
      else {
        const cap = falloff(y - joint[1], z - joint[2] - 0.052, 0.053, 0.027)
        const heel = falloff(y - 0.074, z - body.legs[side].ankle[2] + 0.038, 0.053, 0.026)
        tone.lerp(pale, 0.18 * cap).lerp(shadow, 0.26 * heel)
      }
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigments.setXYZ(i, tone.r, tone.g, tone.b)
  }
  setHair(a, g)
}

export function eddy(w, o) {
  const a = o.actor
  const { b, body, character } = a
  sculpt(a)

  const x = X(a.u - 19)
  let wet = Z(a.v - 44)
  let dry = Z(a.v - 20)
  for (let i = 0; i < 16; i++) {
    const z = (wet + dry) * 0.5
    if (terrainY(w.ground, x, z) < waterY) wet = z
    else dry = z
  }
  a.focusTarget = new Vector3(x, waterY, (wet + dry) * 0.5)
  o.rotation.y = Math.atan2(x - o.position.x, a.focusTarget.z - o.position.z) + 0.24
  a.restBend = 0.112
  a.restPitch = -0.027
  a.restYaw = -0.22
  a.restTilt = 0.034
  a.pitch = 0.45
  a.yaw = -0.26
  a.elbowDirection = { '-1': [-0.89, -0.38, -0.36], 1: [0.77, -0.54, -0.42] }
  character.clutch = 0.13
  character.envelope = voice

  const [period, at] = character.cue
  const turn = new Quaternion()
  const roll = new Quaternion()
  const direction = new Vector3()
  const seat = new Vector3()
  const offset = new Vector3()
  const toChest = new Matrix4()
  const sightline = new Vector3()
  const grip = body.arms.map(({ shoulder, elbow, wrist, knuckle }) => {
    const root = new Vector3(...shoulder)
    const hinge = new Vector3(...elbow)
    const end = new Vector3(...wrist)
    return {
      root,
      span: root.distanceTo(hinge) + hinge.distanceTo(end),
      forward: new Vector3(...knuckle).sub(end).normalize(),
    }
  })
  let reach = 0
  let palm = 0
  let withdraw = 0
  let fold = 0
  let breath = 0
  a.carry = (side, wrist, out) => {
    const arm = grip[Number(side > 0)]
    if (side < 0) {
      seat.set(-0.236 - 0.019 * breath, 0.531 + 0.041 * breath + 0.043 * fold, 0.483 - 0.04 * fold)
      direction.set(0.064 + 0.08 * fold, -0.94, 0.25 - 0.28 * fold).normalize()
    } else {
      // Swing about the shoulder. The elbow keeps a little slack even
      // at full reach, so the wrist never separates from the forearm.
      seat
        .set(0.08 - 0.049 * reach, -0.94 + 0.18 * reach, 0.31 + 0.34 * reach - 0.053 * withdraw)
        .setLength(arm.span * (0.963 + 0.022 * reach - 0.055 * withdraw))
        .add(arm.root)
      direction.set(-0.093, -0.94, 0.33).normalize()
      if (palm > 0) {
        toChest.multiplyMatrices(o.matrixWorld, b[2]).invert()
        sightline.copy(a.focusTarget).applyMatrix4(toChest).sub(seat).normalize()
        direction.lerp(sightline, 0.79 * palm).normalize()
      }
    }
    turn.setFromUnitVectors(arm.forward, direction)
    turn.premultiply(
      roll.setFromAxisAngle(direction, side < 0 ? -0.29 + 0.18 * fold : 0.18 - 0.59 * palm)
    )
    seat.sub(offset.fromArray(wrist).applyQuaternion(turn))
    out.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }
  a.study = (t) => {
    const cycle = cueCycle(t, period, at)
    const phase = cueOffset(t, character.cue)
    const before = cueOffset(t, character.cue, 3)
    const speed = character.rate * cueSpeed(a.id, cycle)
    const audible = phase * speed
    const i = Math.floor(audible * 20)
    const level = lerp(voice[i] ?? 0, voice[i + 1] ?? 0, audible * 20 - i)
    breath = pulse(before, -1.67, -0.45, -0.16, 0.47)
    reach = pulse(before, -2.63, -0.81, 0.36, 1.73)
    // The palm opens after the elbow starts down. The hand folds back
    // only after the first swell of the sigh has passed.
    palm = pulse(before, -2.16, -0.46, 0.51, 1.62)
    withdraw = pulse(audible, 0.55, 1.14, 1.31, 2.64)
    fold = pulse(audible, 0.18, 0.64, 1.08, 1.71)
    return {
      fix: 0.95 * pulse(before, -2.86, -1.18, 1.56, 3.07),
      incline: -0.043 * breath + 0.038 * fold,
      pitch: -0.043 * breath + 0.061 * fold,
      yaw: -0.044 * reach + 0.031 * fold,
      tilt: 0.044 * reach - 0.026 * fold - 0.013 * withdraw,
      brow: 0.28 * breath - 0.18 * fold,
      smile: -0.12 * breath - 0.17 * fold,
      squint: 0.15 * reach + 0.22 * fold,
      breath: 0.39 * breath - 0.29 * fold - 0.1 * level,
      part: 0.09 * breath,
      blink: 0.45 * pulse(audible, 0.47, 0.77, 0.82, 1.13),
      leftCurl: 0.09 * breath + 0.21 * fold,
      rightCurl: -0.23 * palm + 0.08 * fold + 0.12 * withdraw,
    }
  }
}
