import { nativePalm } from '../nativeHand.js'
import { supporting } from '../cast.js'
import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { cuts } from '../../foley.js'
import { color, fb } from '../../paint.js'
import { Model } from '../art.js'
import { digit } from '../extremities.js'
import { skins } from '../portrait.js'
import { setHair } from '../procession/portrait.js'
import { kneePads } from '../retinue/ground.js'
import { bind, pulse } from '../rig.js'
import { sweep } from '../sculpt.js'

const profile = {
  name: 'Резчица по кости за костром',
  build: [0.68, -0.22, 0.38, -0.66],
  face: [0.47, -0.64, 0.92, 0.28, 0.69, -0.24, -0.71, -0.56],
  tones: [0.31, -0.84, -0.93, 0.46, 0.61],
  look: -0.86,
  pitch: 0.32,
  brace: 0.94,
  voice: 'sigh',
  rate: 0.83,
  breath: 2.93,
}
export default profile

const { clamp, euclideanModulo, smoothstep } = MathUtils
const dab = (x, y, w, h) => Math.exp(-((x / w) ** 2) - (y / h) ** 2)
const light = color(0xca9878)
const ochre = color(0x9f6e52)
const umber = color(0x624436)
const ember = color(0xa5624c)
const ash = color(0x554a41)
const hair = color(0x32221c)
const strand = color(0x785542)
const bone = color(0xc2aa85)
const boneShadow = color(0x77604c)
const [, sighLength, contour] = cuts.sigh
const envelope = contour.map((v, i) => v * clamp((sighLength - i / 20) / (0.18 * profile.rate), 0, 1))

function portrait(p, dye, pigment, joint) {
  const { x, y, z } = p
  const side = Math.abs(x)
  const front = smoothstep(z, 0.27, 0.68)
  const grain = fb(35 * x - 8 * z, 27 * y + 13 * z)
  const cheek = front * dab(side - 0.4, y + 0.196 - 0.14 * x, 0.15, 0.105)
  const hollow = front * dab(side - 0.425, y + 0.352 - 0.18 * x, 0.109, 0.121)
  const orbit = front * dab(side - 0.28, y + 0.055 + 0.16 * x, 0.163, 0.07)
  const nose = front * dab(x - 0.025 + 0.054 * y, y + 0.235, 0.154, 0.137)
  const chin = front * dab(x + 0.03, y + 0.627, 0.185, 0.091)
  const fold = front * dab(side - 0.238 - 0.36 * (y + 0.39), y + 0.412, 0.043, 0.106)
  const mouth = front * dab(side - 0.17, y + 0.479 - 0.13 * x, 0.105, 0.069)
  p.z += 0.035 * cheek - 0.024 * hollow - 0.02 * orbit + 0.024 * nose + 0.018 * chin - 0.01 * fold
  p.y -= 0.026 * mouth - 0.013 * nose
  if (joint === 12) return
  dye
    .lerp(ochre, 0.1 + 0.18 * grain)
    .lerp(light, (0.44 * cheek + 0.28 * chin + 0.27 * nose) * (0.65 + 0.45 * grain))
    .lerp(ember, 0.22 * nose + 0.18 * cheek)
    .lerp(umber, 0.37 * orbit + 0.28 * hollow + 0.15 * fold)
  if (joint !== 3) return

  const around = Math.atan2(x, z + 0.19)
  const facing = Math.cos(around)
  const back = smoothstep(-facing, 0.25, 1)
  const line = 0.28 + 0.3 * facing + 0.058 * Math.sin(2 * around) - 0.067 * back
  const stroke = Math.cos(32 * around + 10 * y + 5 * y * Math.sin(around - 0.35) + 1.9 * grain)
  const ear = dab(facing - 0.12, y + 0.055, 0.31, 0.29) * smoothstep(side, 0.54, 0.74)
  const cap = (1 - ear) * smoothstep(y - line - 0.017 * stroke, -0.054, 0.077)
  const knot = back * dab(x + 0.15, y - 0.06, 0.32, 0.28)
  const relief = cap * (0.027 + 0.01 * stroke + 0.045 * knot)
  p.x += Math.sin(around) * relief
  p.y += 0.026 * cap * smoothstep(y, 0.22, 0.92)
  p.z += facing * relief
  dye.lerp(pigment.copy(hair).lerp(strand, 0.11 + 0.28 * grain + 0.089 * stroke), cap)
}

function torso(body, p, dye, c, s) {
  const { x, y, z } = p
  const h = c * (y - body.pelvis) + s * z - x * body.dip
  const depth = c * z - s * (y - body.pelvis) + x * Math.sin(body.yaw)
  const side = Math.abs(x)
  const back = 1 - smoothstep(depth, -0.109, -0.045)
  const front = smoothstep(depth, 0.071, 0.134)
  const blade = back * dab(side - 0.104 - 0.25 * (h - 0.4), h - 0.416 + 0.18 * x, 0.045, 0.102)
  const spine = back * dab(x - 0.015 * Math.sin(10 * h), h - 0.31, 0.022, 0.204)
  const waist = back * dab(side - 0.099, h - 0.171 + 0.15 * x, 0.055, 0.079)
  const crest = back * dab(side - 0.096, h - 0.025 - 0.18 * x, 0.069, 0.092)
  const ribs = front * dab(side - 0.117, h - 0.271 + 0.21 * side, 0.052, 0.083)
  const hollow = front * dab(x + 0.024, h - 0.136, 0.128, 0.049)
  const grain = fb(26 * x + 12 * depth, 35 * h - 14 * x)
  const brush = Math.sin(91 * h + 26 * x + 2 * Math.sin(11 * x + 17 * h))
  const relief =
    -0.018 * blade -
    0.007 * spine -
    0.012 * crest +
    0.008 * waist +
    0.007 * ribs * (1 + 0.28 * brush) -
    0.008 * hollow
  p.z += c * relief
  p.y -= s * relief
  dye
    .lerp(ochre, 0.13 + 0.23 * grain)
    .lerp(light, (0.33 * blade + 0.22 * spine + 0.25 * crest + 0.15 * ribs) * (0.8 + 0.14 * brush))
    .lerp(umber, 0.23 * waist + 0.26 * hollow + 0.1 * ribs * (1 - grain))
}

function sculpt(a) {
  const skin = a.o.geometry.clone()
  const { position, joints, color: pigment } = skin.attributes
  const p = new Vector3()
  const dye = ochre.clone()
  const locks = hair.clone()
  const c = Math.cos(a.body.theta)
  const s = Math.sin(a.body.theta)
  let eyes = false
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const neck = joint === 3 && joints.getY(i) === 2
    eyes ||= joint === 4
    if (neck && eyes) continue
    p.fromBufferAttribute(position, i)
    dye.fromBufferAttribute(pigment, i)
    if (joint < 3 || neck) torso(a.body, p, dye, c, s)
    else if (joint === 3 || (joint >= 7 && joint <= 12)) {
      portrait(p.applyMatrix4(a.b[29]), dye, locks, joint)
      p.applyMatrix4(a.b[28])
    } else if (joint >= 13) {
      const { x, y, z } = p
      const grain = fb(48 * x + 18 * z, 37 * y - 13 * x)
      const kneecap = joint === 19 || joint === 22 ? dab(y - 0.102, z - 0.179, 0.071, 0.071) : 0
      const heel = joint === 21 || joint === 24 ? 0.73 : 0
      const grit = (1 - smoothstep(y, 0.05, 0.24)) * (0.2 + 0.39 * grain + heel)
      dye
        .lerp(ochre, 0.16 + 0.18 * grain)
        .lerp(light, 0.28 * kneecap * grain)
        .lerp(ember, 0.31 * kneecap)
        .lerp(ash, 0.51 * grit)
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  setHair(a, skin)
}

function handFrame({ d, wrist, knuckle, id }) {
  const origin = new Vector3(...wrist)
  const length = new Vector3(...knuckle).sub(origin).normalize()
  const inward = new Vector3(-d, 0, 0.18)
  inward.addScaledVector(length, -length.dot(inward)).normalize()
  const across = new Vector3().crossVectors(inward, length).multiplyScalar(-d)
  const point = (l, v, h) =>
    origin.clone().addScaledVector(length, l).addScaledVector(across, v).addScaledVector(inward, h)
  return { d, joint: id + 2, origin, inward, across, length, point }
}

function hands(w, a, frames) {
  const base = a.o.geometry
  const { joints } = base.attributes
  const indices = []
  const oldHand = (i) => joints.getX(i) === 15 || joints.getX(i) === 18
  for (let i = 0; i < base.index.count; i += 3) {
    const v = [base.index.getX(i), base.index.getX(i + 1), base.index.getX(i + 2)]
    if (!v.some(oldHand)) indices.push(...v)
  }
  base.setIndex(indices)
  const m = new Model(w, a.u, a.v, '')
  const warm = color(skins[a.k]).lerp(ember, 0.28)
  const flesh = color(skins[a.k]).lerp(ash, 0.16).getHex()
  const paint = warm.clone()
  for (const { d, joint, inward, point, across } of frames) {
    const first = m.shapes.length
    const palm = [
      [-0.026, 0, 0, 0.023, 0.019],
      [0.002, 0, 0, 0.027, 0.021],
      [0.035, -0.003, 0.001, 0.035, 0.018],
      [0.068, -0.004, 0.002, 0.037, 0.015],
      [0.088, -0.003, 0.003, 0.029, 0.009],
      [0.099, -0.004, 0.003, 0.016, 0.003],
    ]
    sweep(
      m,
      palm.map(([l, v, h, r, t]) => [...point(l, v, h), r, t]),
      (x, y, z) => paint.copy(warm).lerp(light, 0.18 + 0.36 * fb(x * 42, y * 40 + z * 9)),
      w.cpu ? 10 : 16,
      inward.toArray()
    )
    nativePalm(m.shapes.at(-1), supporting(), w.cpu ? 10 : 16)
    const back = inward.clone().negate().toArray()
    for (let i = 0; i < 4; i++) {
      const flex = d < 0 ? 1.5 + 0.23 * i : 0.51 + 0.36 * i
      const reach = [0.073, 0.082, 0.074, 0.059][i]
      digit(
        m,
        (t) => {
          const u = flex * t
          return point(
            0.078 + (reach * Math.sin(u)) / flex,
            (i - 1.5) * 0.0175 + 0.004 * t,
            0.002 + (reach * (1 - Math.cos(u))) / flex
          ).toArray()
        },
        0.0098 - 0.00065 * i,
        flesh,
        back,
        0.86,
        1,
        i + 1
      )
    }
    digit(
      m,
      (t) => point(0.043 + 0.082 * t, -0.022 - 0.05 * t + 0.058 * t * t, 0.004 + 0.036 * t).toArray(),
      0.013,
      flesh,
      across.clone().negate().toArray(),
      0.86,
      1,
      0
    )
    for (const g of m.shapes.slice(first)) {
      bind(g, joint)
      g.setAttribute('art', new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3))
    }
  }
  const merged = mergeGeometries([base, ...m.shapes])
  merged.sitter = a.body
  merged.computeBoundingSphere()
  a.o.geometry = merged
  base.dispose()
  for (const g of m.shapes) g.dispose()
}

function blank(w, a, frame) {
  const m = new Model(w, a.u, a.v, 'Костяная заготовка · ' + a.o.name)
  const pigment = bone.clone()
  const rows = [
    [-0.047, 0.001, 0.001],
    [-0.041, 0.012, 0.008],
    [-0.024, 0.013, 0.009],
    [0.009, 0.01, 0.008],
    [0.049, 0.011, 0.008],
    [0.064, 0.007, 0.004],
    [0.067, 0.001, 0.001],
  ]
  sweep(
    m,
    rows.map(([l, r, h]) => [...frame.point(0.119, l, 0.035), r, h]),
    (x, y, z) => pigment.copy(boneShadow).lerp(bone, 0.35 + 0.6 * fb(x * 73, y * 49 + z * 52)),
    w.cpu ? 8 : 14,
    frame.inward.toArray()
  )
  const o = m.place()
  o.matrixAutoUpdate = false
  a.o.add(o)
  return o
}

export function carver(w, o, guard) {
  const a = o.actor
  const { b, body, character } = a
  const frames = body.arms.map(handFrame)
  sculpt(a)
  hands(w, a, frames)
  kneePads(a, w.ground)

  a.bank = w.ground
  a.focusTarget = guard
  a.restBend = 0.28
  a.restYaw = -0.13
  a.restPitch = 0.32
  a.restTilt = 0.053
  a.pitch = 0.38
  a.elbowDirection = { '-1': [-0.78, -0.51, -0.37], 1: [0.76, -0.52, -0.37] }
  character.envelope = envelope
  character.clutch = 0.11

  const work = blank(w, a, frames[0])
  const pose = new Quaternion()
  const roll = new Quaternion()
  const aim = new Vector3()
  const normal = new Vector3()
  const palm = new Vector3()
  const cross = new Vector3()
  const seat = new Vector3()
  const offset = new Vector3()
  let glance = 0
  let intake = 0
  let release = 0
  let inspect = 0
  let brush = 0
  a.carry = (side, wrist, target) => {
    const holding = side < 0
    const frame = frames[Number(!holding)]
    if (holding) {
      seat.set(-0.164 - 0.019 * glance, 0.578 + 0.052 * inspect - 0.027 * release, 0.357)
      aim.set(0.61, -0.05 + 0.18 * inspect, 0.79)
      normal.set(-0.05, 1, 0.05)
    } else {
      seat.set(
        0.157 + 0.072 * glance - 0.028 * brush,
        0.629 + 0.059 * intake - 0.039 * release,
        0.451 - 0.028 * brush - 0.058 * glance
      )
      aim.set(-0.79, -0.11 - 0.19 * brush, 0.43)
      normal.set(-0.07, -1, -0.15)
    }
    aim.normalize()
    normal.addScaledVector(aim, -normal.dot(aim)).normalize()
    pose.setFromUnitVectors(frame.length, aim)
    palm.copy(frame.inward).applyQuaternion(pose)
    pose.premultiply(
      roll.setFromAxisAngle(aim, Math.atan2(aim.dot(cross.crossVectors(palm, normal)), palm.dot(normal)))
    )
    seat.sub(offset.fromArray(wrist).applyQuaternion(pose))
    target.makeRotationFromQuaternion(pose).setPosition(seat).premultiply(b[2])
  }

  const [period, at] = character.cue
  const [chainPeriod, chainAt] = guard.character.cue
  a.study = (t) => {
    const beat = euclideanModulo(t - at + 3.1, period) - 3.1
    const chain = euclideanModulo(t - chainAt, chainPeriod)
    const near = 1 - smoothstep(o.position.distanceTo(guard.o.position), 4.6, 7.2)
    const listen = near * pulse(chain, 0.32, 0.91, 1.45, 2.85)
    const hesitation = near * pulse(beat, -2.28, -0.77, 0.11, 1.65)
    glance = Math.max(listen, hesitation)
    intake = pulse(beat, -0.92, -0.34, -0.08, 0.32)
    release = pulse(beat, 0.09, 0.54, 0.91, sighLength / character.rate)
    inspect = pulse(beat, 0.93, 1.82, 2.34, 3.26)
    brush = Math.max(
      pulse(beat, -5.71 + period, -5.24 + period, -5.13 + period, -4.75 + period),
      pulse(beat, 2.07, 2.47, 2.51, 3.05)
    )
    return {
      fix: 0.89 * glance,
      pitch: -0.095 * glance + 0.076 * inspect + 0.05 * release,
      yaw: -0.09 * listen + 0.043 * inspect,
      tilt: 0.065 * listen - 0.045 * inspect,
      incline: -0.039 * intake + 0.024 * release + 0.039 * inspect,
      breath: 0.38 * intake - 0.38 * release,
      brow: 0.26 * listen + 0.13 * intake - 0.32 * release,
      squint: 0.23 * inspect + 0.25 * release,
      smile: -0.19 * release,
      part: 0.064 * intake,
      blink: 0.31 * pulse(beat, 0.69, 0.95, 1, 1.27),
    }
  }

  ;(w.afterHands ??= []).push(() => {
    work.matrix.copy(b[frames[0].joint])
    work.matrixWorldNeedsUpdate = true
  })
}
