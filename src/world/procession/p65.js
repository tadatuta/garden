import * as T from 'three'
import { color, fb } from '../../paint.js'
import { gold, teal } from '../art.js'
import { pivot, pulse } from '../rig.js'

export default {
  name: 'Седой хранитель знамени',
  build: [0.81, -0.54, 0.52, -0.19],
  face: [-0.46, 0.43, 0.31, 0.57, -0.56, 0.86, -0.43, -0.65],
  tones: [0.29, -0.33, 0.45, -0.19, -0.14],
  cloth: 0x302a25,
  thread: 0x574731,
  metal: 'iron',
  cut: 'round',
  look: -0.31,
  pitch: -0.33,
  brace: 0.46,
  voice: 'chain',
  rate: 0.91,
  breath: 5.23,
}

// The painted head and shoulders are nearly black, with a broken glint at
// the cheek. Treat this guard's helmet, sleeves and hose as part of that mass.
function darken(o, a) {
  const g = o.geometry.clone()
  const { position: p, joints, color: dye } = g.attributes
  const head = new T.Vector3(),
    shade = new T.Color()
  const helmet = color(teal),
    trim = color(gold),
    suit = color(0x42404a)
  const cap = color(0x302e29),
    rim = color(0x493d2d),
    wool = color(0x332b26)
  const cheek = color(0x9b7147)
  const hidden = new Uint8Array(p.count)
  const near = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 0.0001
  for (let i = 0; i < p.count; i++) {
    const joint = joints.getX(i)
    head.fromBufferAttribute(p, i)
    shade.fromBufferAttribute(dye, i)
    if (joint === 0) {
      // The shared guard includes a short pike and two loose collar rings.
      // The ensign carries a continuous pole and wears plain dark wool here.
      hidden[i] = 1
      continue
    }
    const grain = fb(31 * head.x + 3 * head.z, 19 * head.y - 2 * head.z)
    if (joint === 3 && near(shade, helmet)) {
      head.applyMatrix4(a.b[29])
      if (head.y < 0.4 && head.z > 0.85 && Math.abs(head.x) < 0.13) hidden[i] = 1
      shade.copy(cap).multiplyScalar(1 + 0.22 * grain)
    } else if (joint === 3 && near(shade, trim)) {
      shade.copy(rim).multiplyScalar(1 + 0.32 * grain)
    } else if (near(shade, suit)) {
      shade.copy(wool).multiplyScalar(1 + 0.29 * grain + 0.065 * Math.sin(head.y * 67 + head.x * 18))
    } else if (joint === 3 && joints.getY(i) === 3) {
      head.applyMatrix4(a.b[29])
      const edge = Math.exp(-(((head.x + 0.29) / 0.22) ** 2 + ((head.y + 0.26) / 0.43) ** 2))
      const lit = T.MathUtils.smoothstep(head.z, 0.33, 0.76)
      shade.multiplyScalar(0.73 + 0.21 * lit + 0.13 * grain).lerp(cheek, edge * lit * 0.23)
    } else if (joint === 15 || joint === 18) {
      shade.multiplyScalar(0.81 + 0.16 * grain)
    }
    dye.setXYZ(i, shade.r, shade.g, shade.b)
  }
  const index = g.index.array
  const visible = []
  for (let i = 0; i < index.length; i += 3)
    if (!(hidden[index[i]] && hidden[index[i + 1]] && hidden[index[i + 2]]))
      visible.push(index[i], index[i + 1], index[i + 2])
  g.setIndex(visible)
  g.sitter = a.body
  o.geometry = g
}

export function bearer(o, period) {
  const a = o.actor
  darken(o, a)
  a.restYaw = -0.21
  a.restPitch = 0.033
  a.restBend = 0.019
  a.study = (t) => {
    const phase = t % period
    const lift = pulse(phase, 8.48, 9.22, 9.83, 11.65)
    const brace = pulse(phase, 8.85, 9.63, 10.12, 11.52)
    const settle = pulse(phase, 14.48, 15.1, 15.45, 16.47)
    return {
      yaw: 0.135 * lift - 0.097 * settle,
      pitch: -0.098 * lift + 0.061 * settle,
      tilt: -0.038 * lift + 0.026 * settle,
      brow: 0.19 * lift - 0.17 * brace,
      smile: -0.24 * brace - 0.08 * settle,
      squint: 0.24 * brace + 0.075 * settle,
      part: 0.071 * brace,
      breath: 0.24 * lift - 0.31 * brace,
      incline: 0.036 * brace,
      leftCurl: -0.23 * settle + 0.11 * brace,
      rightCurl: 0.11 * settle + 0.06 * brace,
    }
  }
  const move = a.update
  const { elbow, id, finger } = a.body.arms[0]
  const hinge = new T.Vector3(),
    turn = new T.Matrix4()
  a.update = (actor, t, eye, distance) => {
    move(actor, t, eye, distance)
    const phase = t % period
    const brace = pulse(phase, 8.83, 9.62, 10.07, 11.6)
    const ease = pulse(phase, 14.3, 15.12, 15.44, 16.61)
    hinge.fromArray(elbow).applyMatrix4(a.b[id])
    // The open hand lifts toward the hip as he steadies the loaded arm.
    pivot(turn, a.b[0], hinge.toArray(), -0.23 * brace + 0.12 * ease, 0.04 * brace, 0.12 * brace)
    for (const joint of [id + 1, id + 2, finger]) a.b[joint].premultiply(turn)
  }
}
