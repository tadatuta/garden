import { cueCycle, cueSpeed } from '../events.js'
import { MathUtils, Quaternion, Vector3 } from 'three'
import { cuts } from '../../foley.js'
import { color, fb } from '../../paint.js'
import { waterY } from '../cycle.js'
import { terrainY } from '../grove.js'
import { X, Z } from '../map.js'
import { setHair } from '../procession/portrait.js'
import { pulse } from '../rig.js'

export default {
  name: 'Красильщица у кромки воды',
  build: [0.34, 0.28, 0.51, 0.17],
  face: [0.42, -0.38, 0.67, -0.26, -0.19, 0.34, 0.53, -0.31],
  tones: [-0.83, 0.21, -0.98, 0.54, 0.68],
  look: 0.27,
  pitch: 0.93,
  brace: 0.87,
  voice: 'sigh',
  rate: 1.09,
  breath: 3.24,
}

const { smoothstep: smooth, lerp } = MathUtils
const dab = (x, y, sx, sy) => Math.exp(-((x / sx) ** 2) - (y / sy) ** 2)
const umber = color(0x624a3b)
const ochre = color(0xb2825c)
const lit = color(0xcb9b70)
const ash = color(0x66665b)
const glint = color(0xdbd1ad)
const stain = color(0x593a2e)
const deposit = color(0x804d37)
const hairDark = color(0x2c241c)
const hairLight = color(0x665138)
const [, , sigh] = cuts.sigh
// The lips use the recorded levels directly. The chest and brows respond
// to the broader contour of the same exhale.
const breathCurve = sigh.map(
  (_, i) =>
    ((sigh[i - 3] ?? 0) +
      (sigh[i - 2] ?? 0) * 2 +
      (sigh[i - 1] ?? 0) * 3 +
      sigh[i] * 4 +
      (sigh[i + 1] ?? 0) * 3 +
      (sigh[i + 2] ?? 0) * 2 +
      (sigh[i + 3] ?? 0)) /
    16
)

function model(a) {
  const { body, b, o } = a
  const g = o.geometry.clone()
  const { position, joints, color: pigment } = g.attributes
  const p = new Vector3()
  const dye = umber.clone()
  const hair = hairDark.clone()
  const c = Math.cos(body.theta)
  const s = Math.sin(body.theta)
  let eyes = false
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    const link = joints.getY(i)
    eyes ||= bone === 4
    if (eyes && bone === 3 && link === 2) continue
    dye.fromBufferAttribute(pigment, i)
    p.fromBufferAttribute(position, i)
    if (bone >= 3 && bone <= 12 && link !== 2) {
      const { x, y, z } = p.applyMatrix4(b[29])
      const side = Math.abs(x)
      const front = smooth(z, 0.29, 0.66)
      const cheek = front * dab(side - 0.405, y + 0.137 + 0.07 * x, 0.156, 0.131)
      const hollow = front * dab(side - 0.435, y + 0.355 + 0.08 * x, 0.121, 0.137)
      const eyelid = front * dab(side - 0.27, y + 0.034, 0.161, 0.085)
      const nose = front * dab(x + 0.007 + 0.022 * y, y + 0.137, 0.085, 0.231)
      const brow = front * dab(side - 0.21, y - 0.174 + 0.12 * x, 0.176, 0.066)
      const jaw = front * dab(side - 0.348, y + 0.585 - 0.41 * (side - 0.348), 0.167, 0.093)
      const stroke = fb(22 * x + 5 * y, 21 * y - 8 * z)
      p.z += 0.017 * cheek - 0.014 * hollow + 0.015 * nose
      if (bone === 3) p.z += 0.016 * brow + 0.012 * jaw
      if (bone === 3 || bone >= 7)
        dye
          .lerp(umber, 0.13 + 0.14 * hollow + 0.08 * stroke)
          .lerp(lit, (0.36 * cheek + 0.14 * nose) * (0.7 + 0.63 * stroke))
          .lerp(glint, (0.28 * brow + 0.13 * jaw) * (0.71 + 0.45 * stroke))
          .lerp(ash, 0.18 * eyelid + 0.12 * hollow)
          .multiplyScalar(1 - 0.18 * eyelid - 0.1 * hollow)
      if (bone === 3) {
        // The sweep leaves one corner of the forehead higher and turns
        // into a short lock at the opposite temple.
        const angle = Math.atan2(x, z + 0.045)
        const facing = Math.cos(angle)
        const grain = fb(22 * x - 11 * z, 19 * y + 8 * x)
        const flow = 18 * (angle - 0.43 * y * Math.sin(angle + 0.18)) + 4 * y + 1.3 * grain
        // Fade the radial displacement towards the crown where the
        // meridians meet. Keep the two sides of the nape continuous.
        const radius = smooth(Math.hypot(x, z + 0.045), 0.035, 0.48)
        const wave = radius * (0.67 * Math.sin(flow) + 0.33 * Math.sin(2 * flow + grain))
        const temple = dab(angle - 0.68 - 0.52 * (y - 0.34), y - 0.33, 0.16, 0.166)
        const sweep = smooth(facing, 0.44, 0.91) * 0.11 * Math.sin(1.67 * angle + 0.28)
        const nape = (1 - smooth(facing, -0.87, -0.26)) * dab(x + 0.059, y, 0.57, 0.49)
        const crest =
          0.197 + 0.254 * facing - sweep - 0.155 * temple - 0.18 * nape + 0.041 * wave + 0.049 * grain
        const ear = (1 - smooth(y, 0.105, 0.284)) * smooth(side, 0.55, 0.72)
        const cover = (1 - ear) * smooth(y - crest, -0.062, 0.075)
        const part = dab(angle + 0.24 + 0.45 * y, y - 0.674, 0.098, 0.23)
        const rim = smooth(y, 0.22, 0.73) * (0.5 + 0.48 * Math.sin(angle + 0.74))
        const raised =
          cover *
          radius *
          (0.017 + 0.009 * wave + 0.011 * rim + 0.017 * temple + 0.019 * nape - 0.011 * part)
        hair.copy(hairDark).lerp(hairLight, 0.22 + 0.18 * wave + 0.39 * rim + 0.28 * part + 0.15 * grain)
        dye.lerp(hair, cover)
        p.x += raised * Math.sin(angle)
        p.y += cover * (0.023 * smooth(y, 0.22, 0.94) - 0.024 * nape)
        p.z += raised * facing
      }
      p.applyMatrix4(b[28])
    } else {
      const { x, y, z } = p
      const h = c * (y - body.pelvis) + s * z - x * body.dip
      const depth = c * z - s * (y - body.pelvis) + x * Math.sin(body.yaw)
      const side = Math.abs(x)
      const stroke = fb(20 * x + 9 * depth, 25 * y - 13 * z)
      dye.lerp(umber, 0.08 + 0.13 * stroke).multiplyScalar(0.94 + 0.14 * stroke)
      if (bone <= 2 || (bone === 3 && link === 2)) {
        const back = 1 - smooth(depth, -0.105, -0.039)
        const front = smooth(depth, 0.039, 0.111)
        const blade = back * dab(side - 0.081 - 0.27 * (h - 0.438), h - 0.44 + 0.08 * x, 0.054, 0.087)
        const spine = back * dab(x + 0.007 * Math.sin(h * 13), h - 0.323, 0.023, 0.167)
        const waist = back * dab(side - 0.087, h - 0.219 + 0.11 * x, 0.041, 0.102)
        const hip = back * dab(side - 0.121, h - 0.061 - 0.13 * x, 0.064, 0.084)
        const ribs = front * dab(side - 0.116, h - 0.329 + 0.28 * side, 0.065, 0.041)
        const fold = front * dab(side - 0.078, h - 0.141 - 0.18 * side, 0.069, 0.037)
        // Narrow strokes turn over the shoulder, breaking either side
        // of the vertebral groove as the back rounds towards the hips.
        const shoulder = back * dab(side - 0.114, h - 0.515 + 0.29 * side, 0.092, 0.029)
        const column = back * dab(side - 0.032 - 0.049 * h, h - 0.276, 0.021, 0.133)
        const collar = front * dab(side - 0.082, h - 0.461 - 0.24 * side, 0.072, 0.021)
        const grain = fb(52 * x - 13 * h, 12 * h + 14 * depth)
        const shape =
          -0.009 * blade +
          0.0048 * spine +
          0.0045 * waist -
          0.0037 * hip +
          0.0031 * ribs -
          0.004 * shoulder -
          0.0035 * column +
          0.003 * collar -
          0.0025 * fold
        p.y -= s * shape
        p.z += c * shape
        dye
          .lerp(lit, (0.43 * blade + 0.17 * hip + 0.15 * ribs) * (0.72 + 0.61 * stroke))
          .lerp(glint, (0.48 * shoulder + 0.19 * column + 0.25 * collar) * (0.68 + 0.49 * grain))
          .lerp(ash, 0.25 * waist + 0.16 * fold)
          .multiplyScalar(1 - 0.21 * spine - 0.13 * waist - 0.14 * fold)
      } else if ((bone >= 13 && bone <= 18) || bone === 25 || bone === 26) {
        const arm = body.arms[bone < 16 || bone === 25 ? 0 : 1]
        const [ex, ey, ez] = arm.elbow
        const [wx, wy, wz] = arm.wrist
        const elbow = dab(x - ex, y - ey, 0.089, 0.092)
        // Use the forearm in the bind pose. The wash on the fingertips
        // and the light along the ulna follow the wrist as it rolls.
        const along = (y - wy) / (ey - wy)
        const across = arm.d * (x - lerp(wx, ex, along))
        const dorsal = z - lerp(wz, ez, along)
        const tendon = dab(across - 0.032, along - 0.31, 0.017, 0.32)
        const distal = wy - y + 0.45 * (z - wz)
        const stainStroke = 0.59 + 0.57 * fb(39 * (x - wx) + 16 * (z - wz), 28 * (y - wy))
        const fingers = smooth(distal + 0.024 * (stainStroke - 0.75), 0.019, 0.146)
        const palm = dab(across + 0.018, distal - 0.081, 0.026, 0.051)
        const knuckle = dab(distal - 0.083 - 0.18 * dorsal, across - 0.014, 0.016, 0.014)
        dye
          .lerp(ochre, 0.24 * elbow)
          .lerp(glint, (0.39 * tendon + 0.32 * knuckle) * (0.73 + 0.47 * stroke))
          .lerp(deposit, 0.29 * palm * stainStroke)
          .lerp(stain, fingers * stainStroke * (arm.d > 0 ? 0.69 : 0.49))
          .multiplyScalar(1 - 0.12 * dab(y - ey + 0.017, z - ez - 0.035, 0.038, 0.048))
      } else {
        const leg = body.legs[bone < 22 ? 0 : 1]
        const [, ky, kz] = leg.knee
        const knee = dab(y - ky, z - kz - 0.056, 0.078, 0.089)
        const ankle = 1 - smooth(y, 0.025, 0.175)
        dye
          .lerp(ochre, knee * (0.23 + 0.21 * stroke))
          .lerp(ash, ankle * (0.28 + 0.14 * stroke))
          .multiplyScalar(1 - ankle * (0.11 + 0.11 * stroke))
      }
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  setHair(a, g)
}

export function waterside(w, o) {
  const a = o.actor
  const { b, body, character } = a
  const [period, at] = character.cue
  model(a)

  // Follow the reflection where the sloping ground meets the water.
  const x = X(a.u + 22)
  let wet = Z(a.v - 18)
  let dry = Z(a.v + 2)
  for (let i = 0; i < 12; i++) {
    const z = (wet + dry) / 2
    if (terrainY(w.ground, x, z) < waterY) wet = z
    else dry = z
  }
  a.focusTarget = new Vector3(x, waterY, (wet + dry) / 2)
  a.restBend = 0.022
  a.restPitch = 0.05
  a.restYaw = 0.045
  a.restTilt = 0.021
  a.pitch = 0.34
  a.yaw = 0.18
  character.clutch = 0.09

  const turn = new Quaternion()
  const roll = new Quaternion()
  const aim = new Vector3()
  const seat = new Vector3()
  const offset = new Vector3()
  const rest = body.arms.map(({ wrist, knuckle }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  a.elbowDirection = { '-1': [-0.76, -0.52, -0.25], 1: [0.78, -0.48, -0.31] }

  let intake = 0
  let lift = 0
  let outward = 0
  let settle = 0
  a.carry = (side, wrist, target) => {
    if (side < 0) {
      seat.set(-0.196 - 0.017 * lift, 0.525 + 0.055 * lift - 0.018 * settle, 0.613 + 0.035 * outward)
      aim.set(0.077 + 0.116 * lift, -0.89 + 0.095 * lift, 0.31 + 0.19 * outward)
    } else {
      // Leave slack in the elbow even when the fingers open.
      seat.set(0.225 + 0.022 * outward, 0.53 + 0.031 * outward, 0.571 + 0.061 * outward)
      aim.set(-0.038 + 0.067 * settle, -0.91 + 0.19 * outward, 0.36 + 0.21 * outward)
    }
    aim.normalize()
    turn.setFromUnitVectors(rest[Number(side > 0)], aim)
    turn.premultiply(roll.setFromAxisAngle(aim, side < 0 ? -0.18 + 0.18 * intake : 0.15 - 0.3 * outward))
    seat.sub(offset.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }

  a.study = (t) => {
    // Use the upcoming take through the preparatory breath.
    const cycle = cueCycle(t + 2, period, at)
    const time = t - (at + cycle * period)
    const speed = character.rate * cueSpeed(a.id, cycle)
    const audible = time * speed
    const sample = audible * 20
    const i = Math.floor(sample)
    const exhale = lerp(breathCurve[i] ?? 0, breathCurve[i + 1] ?? 0, sample - i)
    intake = pulse(time, -1.24, -0.37, -0.06, 0.3)
    lift = pulse(time, -1.05, -0.28, 0.015, 0.48)
    outward = pulse(audible, 0.025, 0.42, 0.76, 1.37)
    const release = pulse(audible, 0.13, 0.55, 0.91, 1.53)
    settle = pulse(audible, 0.75, 1.17, 1.44, 2.24)
    const sight = pulse(time, -1.38, -0.66, 0.83, 2.19)
    return {
      fix: 0.85 * sight,
      yaw: 0.044 * intake - 0.039 * settle,
      pitch: -0.071 * intake + 0.037 * settle,
      tilt: 0.059 * outward - 0.027 * settle,
      incline: -0.042 * intake + 0.042 * settle,
      brow: 0.22 * intake - 0.25 * exhale,
      smile: -0.13 * intake - 0.12 * exhale,
      squint: 0.25 * outward + 0.15 * exhale,
      breath: 0.28 * intake - 0.36 * exhale,
      part: 0.053 * intake * (1 - exhale),
      blink: 0.56 * pulse(time, 0.78, 1.2, 1.25, 1.7),
      leftCurl: 0.13 * intake - 0.1 * outward,
      rightCurl: -0.17 * release + 0.11 * settle,
    }
  }
}
