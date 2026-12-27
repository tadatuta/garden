import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, fb } from '../../paint.js'
import { Forms } from '../../forms.js'
import { Model, gold, teal } from '../art.js'
import { bind, pivot, pulse } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
  name: 'Встревоженный латник',
  build: [0.69, -0.21, 0.52, 0.37],
  face: [-0.32, 0.09, 0.71, -0.08, 0.48, 0.9, -0.44, 0.39],
  tones: [-0.42, 0.18, 0.57, 0.42, 0.36],
  cloth: 0x2b2a26,
  thread: 0x4a4034,
  metal: 'iron',
  cut: 'lozenge',
  look: 0.27,
  pitch: 0.19,
  brace: 0.82,
  voice: 'chain',
  rate: 1.14,
  breath: 2.78,
}

const smooth = T.MathUtils.smoothstep
const wash = (x, y, width, height) => Math.exp(-((x / width) ** 2) - (y / height) ** 2)
const samePigment = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 1e-5

// The low iron rim turns down past the ears. Only the small light at
// the cheek breaks the rounded dark mass among the lances.
function skullcap(w, { b, k, body: { face } }) {
  const form = new Forms()
  const pitch = color(0x22211e)
  const scale = color(0x4a4b44)
  const rim = color(0x6a6252)
  const ink = pitch.clone()
  const lower = [
    [0.699, 0.49],
    [0.778, 0.29],
    [0.799, 0.27],
    [0.819, 0.294],
    [0.823, 0.337],
  ]
  const rows = w.cpu ? 14 : 27
  const sides = w.cpu ? 35 : 62
  const cap = rings(
    form,
    lower.length + rows,
    sides,
    (j, a) => {
      const front = Math.cos(a)
      const side = Math.sin(a)
      // The short brow edge exposes the eyes; the rear half covers the nape.
      const skirt = -0.71 * ((1 - front) * 0.5) ** 1.45
      const waviness = 0.014 * Math.sin(3 * a + 0.8) + 0.009 * Math.sin(7 * a - 0.31)
      const t = Math.max(0, (j - lower.length) / (rows - 1))
      const arc = (Math.PI / 2) * t
      const [r, y] = lower[j] ?? [0.82 * Math.cos(arc) ** 0.93, 0.337 + 0.861 * Math.sin(arc)]
      const depth = j < lower.length ? 1 : 1 - Math.sin(arc)
      return [
        r * side * (1 + waviness) - 0.026 * t,
        y + depth * (skirt + 0.034 * side + waviness) + 0.012 * t,
        r * front * (1.14 + waviness) - 0.086 - 0.047 * t,
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const grain = fb(17 * x + 9 * z, 21 * y - 2 * z)
      const scuff = wash(z - 0.38 + 0.56 * (y - 0.28), y - 0.28, 0.19, 0.073)
      const light = smooth(x, 0.18, 0.57) * scuff
      return ink
        .copy(pitch)
        .lerp(scale, 0.3 + 0.22 * smooth(y, 0.16, 0.93) + 0.26 * grain)
        .lerp(rim, light * (row < 5 ? 0.58 : 0.21))
        .multiplyScalar((row < 3 ? 0.61 : 1) + 0.18 * grain)
    }
  )
  const art = new T.BufferAttribute(new Float32Array(cap.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++)
    art.setXYZ(i, 0.16 * cap.attributes.position.getX(i), 0.18 * cap.attributes.position.getY(i), -0.38)
  cap.setAttribute('art', art)
  // The rigid shell follows the skull while excluding facial shape weights.
  bind(cap, 0, face.slot, 1)
  cap.scale(k % 2 ? 1.014 : 0.975, 1, 1).applyMatrix4(b[28])
  return cap
}

function portrait(w, o, a) {
  const skin = o.geometry.clone()
  const { position, color: dye, joints } = skin.attributes
  const iron = color(teal),
    gilt = color(gold),
    wool = color(0x42404a)
  const umber = color(0x332825),
    felt = color(0x292624)
  const cheekLight = color(0xae9a77)
  const point = new T.Vector3()
  const ink = umber.clone()
  const covered = new Uint8Array(position.count)
  let hair = false
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    point.fromBufferAttribute(position, i)
    ink.fromBufferAttribute(dye, i)
    if (joint === 0 || (joint === 3 && (samePigment(ink, iron) || samePigment(ink, gilt)))) {
      covered[i] = 1
      continue
    }
    if (joint >= 3 && joint <= 12) {
      point.applyMatrix4(a.b[29])
      const { x, y, z } = point
      const front = smooth(z, 0.14, 0.63)
      const grain = fb(23 * x + 3 * z, 25 * y - 4 * z)
      // Hair follows the skinned neck in the mesh, with unblended roots.
      const lock = joint === 3 && joints.getY(i) === 2 && (hair || joints.getZ(i) === 0)
      hair ||= lock
      if (lock) {
        // Compress the temples beneath the rim; short strands remain at the nape.
        point.x *= 0.88
        point.y += 0.12 * smooth(-y, 0.18, 0.72)
        point.z *= 0.88
        ink.lerp(umber, 0.77).multiplyScalar(0.71 + 0.19 * grain)
      } else {
        const eye = joint >= 4 && joint <= 8
        const ridge = wash(x - 0.38 + 0.13 * y, y + 0.216 - 0.25 * x, 0.17, 0.089)
        const broken = Math.max(0, 0.74 + 0.7 * grain + 0.16 * Math.sin(71 * x + 13 * y))
        const orbit = wash(Math.abs(x) - 0.27, y + 0.017, 0.2, 0.14)
        const jaw = smooth(-y, 0.57, 0.92)
        const chin = wash(x + 0.026, y + 0.696, 0.24, 0.18)
        point.x += 0.043 * x * jaw
        point.y += 0.059 * jaw
        point.z += front * (0.035 * ridge + 0.033 * chin - 0.024 * orbit)
        ink
          .lerp(umber, eye ? 0.81 : 0.63 + 0.21 * orbit)
          .multiplyScalar(0.82 + 0.21 * grain)
          .lerp(cheekLight, eye ? 0 : 0.65 * ridge * front * broken)
      }
      point.applyMatrix4(a.b[28])
      position.setXYZ(i, point.x, point.y, point.z)
    } else {
      const { x, y, z } = point
      const grain = fb(58 * x + 4 * z, 38 * y - 11 * z)
      if (samePigment(ink, wool) || joint <= 2) {
        const fold = Math.sin(72 * y + 19 * x + 7 * z)
        ink.lerp(felt, 0.36).multiplyScalar(0.89 + 0.16 * grain + 0.08 * fold)
      } else ink.multiplyScalar(0.74 + 0.19 * grain)
    }
    dye.setXYZ(i, ink.r, ink.g, ink.b)
  }
  const indices = skin.index.array
  const visible = []
  for (let i = 0; i < indices.length; i += 3)
    if (!(covered[indices[i]] && covered[indices[i + 1]] && covered[indices[i + 2]]))
      visible.push(indices[i], indices[i + 1], indices[i + 2])
  skin.setIndex(visible)
  const cap = skullcap(w, a)
  o.geometry = mergeGeometries([skin, cap])
  o.geometry.computeVertexNormals()
  o.geometry.computeBoundingSphere()
  o.geometry.sitter = a.body
  skin.dispose()
  cap.dispose()
}

function haft(w, o, a) {
  const m = new Model(w, a.u, a.v, 'Пика латника')
  const wood = color(0x392c22)
  const grain = color(0x65503b)
  const iron = color(0x302f2c)
  const edge = color(0x676456)
  const ink = wood.clone()
  m.rod([0, 0, 0], [0, 2.105, 0], 0.019, 0.014, (x, y, z) =>
    ink.copy(wood).lerp(grain, 0.25 + 0.46 * fb(69 * x + 51 * z, 4 * y))
  )
  // The dark socket overlaps the wood and meets the four forged planes.
  m.rod([0, 1.984, 0], [0, 2.13, 0], 0.022, 0.015, 0x393a34, 10)
  const point = [
    [0.023, 2.09],
    [0.032, 2.174],
    [0.023, 2.243],
    [0, 2.405],
  ]
  rings(
    m,
    point.length,
    4,
    (row, angle) => {
      const [r, y] = point[row]
      return [r * Math.sin(angle), y, 0.49 * r * Math.cos(angle)]
    },
    (x, y, z) => ink.copy(iron).lerp(edge, 0.51 * smooth(-z + x, 0.003, 0.04))
  )
  const spear = m.place(o.scale.y)
  const contact = new T.Vector3()
  const foot = new T.Vector3()
  const axis = new T.Vector3()
  const up = new T.Vector3(0, 1, 0)
  const { id, wrist } = a.body.arms[1]
  const follow = () => {
    foot.set(0.337, 0.004, 0.232).applyMatrix4(o.matrixWorld)
    contact
      .set(0.3, wrist[1] + 0.027, 0.325)
      .applyMatrix4(a.b[id + 2])
      .applyMatrix4(o.matrixWorld)
    spear.position.copy(foot)
    spear.quaternion.setFromUnitVectors(up, axis.subVectors(contact, foot).normalize())
    spear.updateMatrixWorld(true)
  }
  o.updateMatrixWorld(true)
  follow()
  ;(w.afterHands ??= []).push(follow)
}

export function pikeman(w, o, ahead) {
  const a = o.actor
  const { b, character } = a
  const [period, at] = character.cue
  const call = ahead?.character?.cue[1] ?? 16.85
  a.focusTarget = ahead
  a.restBend = 0.016
  a.restYaw = -0.13
  a.restPitch = 0.066
  a.restTilt = -0.024
  portrait(w, o, a)

  let draw = 0
  let brace = 0
  a.study = (t) => {
    const time = T.MathUtils.euclideanModulo(t, period)
    const heard = T.MathUtils.euclideanModulo(t - call, period)
    const listen = pulse(heard, 0.12, 0.57, 1.1, 2.26)
    const gather = pulse(time, at - 1.14, at - 0.42, at - 0.19, at + 0.24)
    brace = pulse(time, at - 0.28, at, at + 0.19, at + 1.12)
    const release = pulse(time, at + 0.49, at + 0.94, at + 1.33, at + 2.39)
    draw = 0.68 * gather + 0.43 * brace + 0.25 * listen
    return {
      fix: ahead ? 0.46 * listen : 0,
      yaw: -0.081 * listen + 0.102 * brace,
      pitch: 0.069 * listen + 0.092 * brace - 0.047 * gather,
      tilt: -0.037 * listen + 0.052 * brace,
      incline: -0.026 * gather + 0.042 * brace,
      brow: 0.18 * listen + 0.11 * gather - 0.26 * brace,
      blink: 0.39 * pulse(time, at - 0.22, at + 0.07, at + 0.14, at + 0.53),
      squint: 0.13 * listen + 0.17 * brace,
      smile: -0.14 * listen - 0.16 * brace,
      breath: 0.28 * gather - 0.33 * release,
      part: 0.045 * gather,
      leftCurl: 0.17 * draw - 0.07 * release,
      rightCurl: 0.062 * brace,
    }
  }
  // One hand steadies the haft. The empty hand draws up beside the hip
  // as the shoulder checks its motion at the clasp's beat.
  a.elbowDirection = { '-1': [-0.72, -0.62, -0.36], 1: [0.64, -0.71, -0.18] }
  a.carry = (side, wrist, target) => {
    if (side > 0) {
      pivot(
        target,
        b[0],
        wrist,
        -0.027 * brace,
        0.056 * brace,
        -0.026 * draw,
        0.016 * draw,
        0.041 * draw,
        0.022 * brace
      )
    } else {
      pivot(
        target,
        b[2],
        wrist,
        -0.22 - 0.39 * draw,
        0.15 + 0.19 * draw,
        -0.17 * draw,
        -0.041 - 0.016 * draw,
        0.026 + 0.121 * draw,
        0.095 + 0.04 * draw
      )
    }
  }
  haft(w, o, a)
}
