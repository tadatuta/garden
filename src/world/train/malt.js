import { MathUtils, Matrix4, Vector3 } from 'three'
import { Model } from '../art.js'
import { hand } from '../people.js'
import { skins } from '../portrait.js'
import { pivot, pulse } from '../rig.js'

const { smoothstep, clamp } = MathUtils
const bell = (x) => Math.exp(-x * x)

// Short ochre locks. The lit part is just above the temple, with
// the lower edge turning up towards the nape.
function crop(v, c) {
  const { x, y, z } = v
  const a = Math.atan2(x, z + 0.07)
  const part = a + 0.13 * y + 0.033 * Math.sin(7 * a - 3 * y)
  const wave = Math.cos(23 * part + 1.37 * Math.sin(3 * y + a))
  const tip = smoothstep(-y, 0.14, 0.83)
  const rear = 1 - smoothstep(z, -0.87, 0.14)
  const temple = bell((z - 0.19) / 0.28) * bell((y + 0.17) / 0.42)
  const roll = 0.089 * bell((y - 0.27) / 0.52) - 0.18 * tip + 0.013 * wave
  v.x *= 1 + roll
  v.z += (z + 0.07) * roll + 0.128 * temple + 0.06 * tip
  v.y += tip * (0.84 * (-0.681 + 0.121 * rear - y) + 0.034 * Math.sin(14 * part)) - 0.097 * temple
  const brush = 0.043 * wave + 0.024 * Math.cos(47 * part - 2.6 * y) + 0.021 * Math.sin(9 * a + 3 * y)
  const gold = 0.601 + 0.087 * y - 0.056 * rear + 0.056 * temple + brush + 0.21 * (c.x - 0.58)
  c.set(gold, 0.795 * gold + 0.024 * temple, 0.458 * gold + 0.036 * temple)
}

// Measure in the curved back's own frame, before the turn towards
// the first rider. The reaching shoulder draws its blade outwards.
function relief(v, c, body) {
  const k = Math.cos(body.theta),
    s = Math.sin(body.theta)
  const y = v.y - body.pelvis
  const up = k * y + s * v.z
  const t = clamp(up / (0.528 + body.dip * v.x), 0, 1)
  const dx = (v.x - 0.007 * Math.sin(6.1 * t)) / Math.cos(body.yaw * t)
  const x = Math.abs(dx)
  const h = up - dx * body.dip * t
  const rear = s * y - k * v.z - dx * Math.sin(body.yaw * t) - 0.022 * Math.sin(5.31 * t)
  const fade = smoothstep(rear, 0.01, 0.079) * (1 - smoothstep(x, 0.153, 0.214))
  if (!fade) return
  const near = dx > 0
  const u = h + (near ? 0.012 : -0.007)
  const edge = x - (near ? 0.099 : 0.083) - (u - 0.403) * (near ? 0.33 : 0.18)
  const blade = bell(edge / 0.05) * bell((u - 0.424) / 0.084)
  const inside = bell((edge + 0.035) / 0.017) * bell((u - 0.424) / 0.069)
  const lower = bell((u - 0.346 - 0.42 * edge) / 0.021) * bell(edge / 0.049)
  const ridge = bell((u - 0.481 - 0.35 * edge) / 0.023) * bell((x - 0.12) / 0.073)
  const neck = bell((h - 0.567 + 0.52 * x) / 0.029) * bell((x - 0.058) / 0.061)
  const groove = bell(x / 0.017) * bell((h - 0.303) / 0.19)
  const cord = bell((x - 0.021 - 0.063 * h) / 0.027) * bell((h - 0.237) / 0.141)
  const waist = bell((x - 0.109) / 0.051) * bell((h - 0.207 - 0.135 * dx) / 0.084)
  const crest = bell((h - 0.133 + 0.31 * (x - 0.052) - 0.062 * dx) / 0.027) * bell((x - 0.101) / 0.066)
  const dimple = bell((x - 0.051) / 0.017) * bell((h - 0.112 - 0.069 * dx) / 0.017)
  const seat = bell((x - 0.082) / 0.067) * bell((h - 0.026 - 0.071 * dx) / 0.081)
  const fold = bell((h + 0.063 - 0.133 * x) / 0.017) * bell((x - 0.096) / 0.078)
  const cleft = bell(x / 0.019) * bell((h - 0.005) / 0.062)
  const lift =
    fade *
    (0.008 * blade -
      0.004 * lower +
      0.004 * ridge +
      0.003 * neck -
      0.003 * groove +
      0.006 * cord -
      0.007 * waist +
      0.005 * crest -
      0.004 * dimple +
      0.005 * seat -
      0.004 * fold -
      0.006 * cleft)
  v.y += s * lift
  v.z -= k * lift
  const light =
    0.067 * inside + 0.099 * ridge + 0.053 * neck + 0.054 * cord + 0.078 * crest + 0.067 * seat
  const shade =
    0.088 * lower + 0.068 * groove + 0.078 * waist + 0.091 * dimple + 0.096 * fold + 0.105 * cleft
  c.multiplyScalar(1 + fade * (light - shade))
  c.z += fade * (0.019 * blade - 0.023 * waist - 0.034 * seat)
}

function shape(w, a) {
  const { o, b, body } = a
  const g = (o.geometry = o.geometry.clone())
  g.sitter = body
  const { position: p, color, joints: j, normal } = g.attributes
  const v = new Vector3(),
    c = new Vector3()
  const saved = normal.array.slice()
  // The rider carries nothing. Ease the fingers out of the riding grip.
  for (const { d, elbow, wrist, finger } of body.arms) {
    const m = new Model(w, a.u, a.v)
    hand(m, elbow, wrist, d, skins[a.k], false, d > 0 ? 0.51 : 0.91, -0.07)
    let start = 0
    while (start < j.count && j.getY(start) !== finger) start++
    for (const { attributes } of m.shapes) {
      for (let i = 0; i < attributes.position.count; i++, start++) {
        p.copyAt(start, attributes.position, i)
        color.copyAt(start, attributes.color, i)
      }
    }
  }
  for (let i = 0; i < p.count; i++) {
    const id = j.getX(i)
    if (id >= 3 && id <= 12 && j.getY(i) !== 2) continue
    v.fromBufferAttribute(p, i)
    c.fromBufferAttribute(color, i)
    if (id === 3) {
      crop(v.applyMatrix4(b[29]), c)
      v.applyMatrix4(b[28])
      j.setZ(i, 0)
    } else {
      if (id <= 2 || id === 19 || id === 22) relief(v, c, body)
      const { x, y, z } = v
      const brush =
        Math.cos(166 * x + 42 * z + 1.7 * Math.cos(26 * y - 11 * x)) * Math.sin(52 * y + 24 * z)
      c.multiplyScalar(0.981 + 0.024 * brush + 0.009 * Math.sin(243 * y + 67 * x))
      c.y *= 0.976
      c.z *= 0.945
    }
    p.setXYZ(i, v.x, v.y, v.z)
    color.setXYZ(i, c.x, c.y, c.z)
  }
  g.computeVertexNormals()
  for (let i = 0; i < p.count; i++)
    if (j.getX(i) >= 3 && j.getX(i) <= 12 && j.getY(i) !== 2)
      normal.setXYZ(i, saved[i * 3], saved[i * 3 + 1], saved[i * 3 + 2])
  g.computeBoundingBox()
  g.computeBoundingSphere()
}

function palm({ wrist, knuckle, d }) {
  const axis = new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  const normal = new Vector3(-d, 0, 0.18)
  normal
    .addScaledVector(axis, -normal.dot(axis))
    .normalize()
    .applyAxisAngle(axis, -0.07 * d)
  const rest = new Matrix4()
    .makeBasis(normal, axis, new Vector3().crossVectors(normal, axis))
    .setPosition(...wrist)
    .invert()
  const near = d > 0
  const aim = (near ? new Vector3(0.92, 0.055, 0.43) : new Vector3(0.33, -0.68, 0.79)).normalize()
  const inward = near ? new Vector3(-0.38, -0.92, 0.35) : new Vector3(0.8, -0.57, -0.6)
  const side = new Vector3().crossVectors(inward, aim).normalize()
  inward.crossVectors(aim, side)
  const end = near ? new Vector3(0.373, 0.328, 0.322) : new Vector3(-0.187, 0.292, 0.063)
  return new Matrix4().makeBasis(inward, aim, side).setPosition(end).multiply(rest)
}

export function malt(w, a) {
  const { o, b, body } = a
  o.name = 'Златоволосый всадник на буланом коне'
  o.position.x = -0.11
  o.rotation.x = -0.15
  o.scale.x = 1.19
  shape(w, a)
  // Long fine bridge, slight chin and a lowered gaze.
  b[27].elements.splice(0, 8, 0.36, -0.29, -0.19, -0.058, 0.28, 0.58, -0.1, 0)
  b[30].fromArray([
    -0.29, -0.41, 0.19, 0.234, -0.44, 0.885, -0.31, 0.13, 0.06, 0, 0.08, -0.11, 0.023, -0.091, -0.17,
    -0.18,
  ])
  b[31].elements.splice(0, 7, 0.14, -0.24, -0.41, -0.13, 0.24, 0.16, 0.16)
  const period = 26.4
  a.character = {
    name: o.name,
    cue: [period, 11.47],
    voice: 'chuckle',
    rate: 1.06,
    look: 0.51,
    pitch: 0.13,
    brace: 0.25,
    clutch: 0.19,
    breath: period / 7,
  }
  const hands = body.arms.map(palm)
  const [x, y, z] = body.face.origin
  const neck = [x, y - 0.108, z - 0.018],
    waist = [body.hips, body.pelvis, 0]
  const shift = new Matrix4()
  let listen = 0,
    check = 0,
    breath = 0,
    gesture = 0
  a.elbowDirection = { '-1': [-0.96, -0.45, 0.036], 1: [-0.272, -0.95, -0.682] }
  a.carry = (d, wrist, target) => {
    const { lip, braced } = a.character
    if (d < 0) {
      // Keep the whole face, including the speaking lips, in the new frame.
      shift.copy(b[3]).invert()
      pivot(
        b[2],
        b[1],
        waist,
        -0.108 + 0.014 * breath + 0.052 * lip - 0.029 * check,
        -0.424 + 0.056 * listen + 0.106 * braced,
        -0.063 - 0.026 * listen,
        0,
        0.005 * breath + 0.008 * lip
      )
      pivot(
        b[3],
        b[2],
        neck,
        0.315 + 0.22 * (a.pitch - 0.1) + 0.076 * listen - 0.039 * check + 0.068 * lip,
        0.839 + 0.149 * a.yaw + 0.143 * listen - 0.185 * check + 0.202 * braced,
        0.04 + 0.051 * listen
      )
      shift.premultiply(b[3])
      for (let i = 4; i <= 12; i++) b[i].premultiply(shift)
      target.multiplyMatrices(b[1], hands[0])
    } else {
      target.multiplyMatrices(b[1], hands[1])
      target.elements[12] += 0.022 * gesture
      target.elements[13] += 0.007 * breath + 0.024 * gesture + 0.012 * lip
      target.elements[14] -= 0.015 * check
    }
  }
  const act = a.update
  a.update = (actor, t, eye, distance) => {
    const beat = t % period
    listen = pulse(beat, 8.54, 9.09, 9.71, 10.52)
    check = pulse(beat, 10.56, 10.93, 11.11, 11.76)
    gesture = pulse(beat, 8.89, 9.43, 9.68, 10.55) + pulse(beat, 11.32, 11.77, 12.21, 13.44)
    breath = Math.sin((2 * Math.PI * t) / a.character.breath + a.phase)
    act(actor, t, eye, distance)
    b[25].copy(b[15])
    for (const { thigh, knee, ankle, d } of body.legs) {
      pivot(shift, b[0], knee, d > 0 ? -0.213 : -0.273, 0, -d * 0.164)
      b[thigh + 1].premultiply(shift)
      b[thigh + 2].premultiply(shift)
      pivot(shift, b[0], ankle, 0.478 + 0.052 * check)
      b[thigh + 2].multiply(shift)
    }
  }
}
