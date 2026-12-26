import { MathUtils, Matrix4, Vector3 } from 'three'
import { Model } from '../art.js'
import { hand } from '../people.js'
import { skins } from '../portrait.js'
import { pivot, pulse } from '../rig.js'

const { smoothstep, clamp } = MathUtils
const bell = (x) => Math.exp(-x * x)
const raised = [0.343, 0.83, 0.45]

// Lift the short forelock off the brow and draw the darker locks
// down behind the ear. Ochre threads follow the turn of the crown.
function chestnut(v, c) {
  const { x, y, z } = v
  const a = Math.atan2(x, z + 0.061)
  const turn = a - 0.19 * y + 0.064 * Math.cos(5 * a - 3.2 * y)
  const wave = Math.sin(17 * turn + 1.18 * Math.sin(4 * y + a))
  const high = smoothstep(z, 0.18, 0.72) * bell((y - 0.43) / 0.24)
  const ends = smoothstep(-y, 0.13, 0.94)
  const temple = bell((z - 0.11) / 0.24) * bell((y + 0.11) / 0.44)
  const roll = 0.051 * bell((y - 0.24) / 0.48) - 0.16 * ends + 0.018 * wave
  v.x *= 1 + roll
  v.y += 0.11 * high + ends * (0.76 * (-0.824 + 0.16 * Math.abs(x) - y) + 0.045 * wave)
  v.z += (z + 0.061) * roll - 0.036 * high + 0.079 * temple + 0.063 * ends
  const glint = bell(Math.sin(14 * turn + 0.57 * wave) / 0.34) * bell((y - 0.13) / 0.64)
  const umber = 0.347 + 0.061 * y - 0.05 * ends + 0.029 * wave + 0.21 * (c.x - 0.38)
  c.set(umber + 0.092 * glint, 0.708 * umber + 0.075 * glint, 0.444 * umber + 0.034 * glint)
}

// The raised arm rotates the near blade outwards. Its lower tip
// rises above the corresponding point on the weight-bearing side.
function back(v, c, body) {
  const k = Math.cos(body.theta),
    s = Math.sin(body.theta)
  const up = k * (v.y - body.pelvis) + s * v.z
  const t = clamp(up / (0.528 + v.x * body.dip), 0, 1)
  const across = (v.x - 0.007 * Math.sin(t * 6.1)) / Math.cos(t * body.yaw)
  const u = Math.abs(across),
    near = across > 0
  const h = up - across * body.dip * t
  const rear =
    s * (v.y - body.pelvis) - k * v.z - across * Math.sin(body.yaw * t) - 0.022 * Math.sin(5.31 * t)
  const fade = smoothstep(rear, 0.008, 0.082) * (1 - smoothstep(u, 0.159, 0.222))
  if (!fade) return
  const high = h + (near ? -0.026 : 0.009)
  const edge = u - (near ? 0.111 : 0.084) - (high - 0.415) * (near ? -0.14 : 0.24)
  const blade = bell(edge / 0.053) * bell((high - 0.421) / 0.076)
  const ridge = bell((high - 0.478 - (near ? 0.52 : 0.27) * edge) / 0.021) * bell((u - 0.111) / 0.067)
  const fold = bell((high - 0.354 - 0.44 * edge) / 0.019) * bell(edge / 0.041)
  const lip = bell((edge + 0.036) / 0.016) * bell((high - 0.416) / 0.063)
  const spine = bell(u / 0.015) * bell((h - 0.29) / 0.19)
  const cord = bell((u - 0.023 - 0.074 * h) / 0.023) * bell((h - 0.24) / 0.151)
  const flank = bell((u - 0.106) / 0.049) * bell((h - 0.197 - 0.094 * across) / 0.083)
  const crest = bell((h - 0.143 + 0.34 * (u - 0.056)) / 0.023) * bell((u - 0.089) / 0.059)
  const dimple = bell((u - 0.047) / 0.019) * bell((h - 0.106) / 0.015)
  const seat = bell((u - 0.08) / 0.058) * bell((h - 0.024 + 0.073 * across) / 0.063)
  const crease = bell(u / 0.015) * bell((h - 0.009) / 0.058)
  const relief =
    fade *
    (0.008 * blade +
      0.004 * ridge -
      0.005 * fold -
      0.003 * spine +
      0.006 * cord -
      0.007 * flank +
      0.005 * crest -
      0.004 * dimple +
      0.009 * seat -
      0.007 * crease)
  v.y += relief * s
  v.z -= relief * k
  const light = 0.088 * lip + 0.096 * ridge + 0.063 * cord + 0.081 * crest + 0.076 * seat
  const shadow = 0.107 * fold + 0.074 * spine + 0.086 * flank + 0.091 * dimple + 0.117 * crease
  c.multiplyScalar(1 + fade * (light - shadow))
  c.z += fade * (0.022 * blade - 0.024 * flank - 0.032 * seat)
}

function leg(v, c, d) {
  const { x, y, z } = v,
    side = x * d
  const thigh = bell((side - 0.307) / 0.091) * bell((y - 0.014) / 0.065) * bell((z - 0.223) / 0.087)
  const knee = bell((side - 0.447) / 0.047) * bell((y + 0.159) / 0.064) * bell((z - 0.367) / 0.042)
  const calf = bell((z - 0.149 - 0.64 * (y + 0.289)) / 0.057) * bell((y + 0.288) / 0.091)
  const shin = bell((z - 0.372 - 0.62 * (y + 0.153)) / 0.026) * bell((y + 0.325) / 0.147)
  const tendon = bell((side - 0.512) / 0.021) * bell((y + 0.449) / 0.066)
  const heel = bell(z / 0.032) * bell((y + 0.571) / 0.034)
  v.z += 0.005 * thigh + 0.005 * knee + 0.003 * shin - 0.008 * calf - 0.004 * heel
  v.x -= d * 0.004 * tendon
  c.multiplyScalar(
    1 + 0.069 * thigh + 0.081 * knee + 0.066 * shin + 0.073 * calf - 0.058 * tendon + 0.057 * heel
  )
  c.z *= 1 - 0.044 * knee - 0.034 * heel
}

function palm(w, a, g, arm) {
  const { d, elbow, wrist, knuckle, finger } = arm
  const near = d > 0
  const dir = new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  const normal = new Vector3(-d, 0, 0.18)
  normal
    .addScaledVector(dir, -normal.dot(dir))
    .normalize()
    .applyAxisAngle(dir, -0.07 * d)
  const rest = new Matrix4()
    .makeBasis(normal, dir, new Vector3().crossVectors(normal, dir))
    .setPosition(...wrist)
  const inverse = rest.clone().invert()
  const m = new Model(w, a.u, a.v)
  hand(m, elbow, wrist, d, skins[a.k], false, near ? 2.28 : 0.76, -0.07)
  const { position: p, color, joints: j } = g.attributes
  const v = new Vector3()
  let at = 0
  while (at < j.count && j.getY(at) !== finger) at++
  for (const [part, shape] of m.shapes.entries()) {
    const attr = shape.attributes
    for (let i = 0; i < attr.position.count; i++, at++) {
      v.fromBufferAttribute(attr.position, i).applyMatrix4(inverse)
      // Separate the thumb from the index and soften the last two fingertips.
      if (near && part > 0 && part < 5) {
        const tip = smoothstep(v.y, 0.082, 0.164)
        v.x -= tip * (0.014 - 0.0014 * part)
        v.z -= tip * (part - 2.5) * 0.004
      } else if (near && part >= 5) {
        const fan = smoothstep(v.y, 0.024, 0.112)
        v.z += 0.027 * fan
        v.y -= 0.024 * fan
        v.x -= 0.017 * fan
      }
      j.setZ(at, Math.round(255 * smoothstep(v.y, 0.086, 0.147)))
      v.applyMatrix4(rest)
      p.setXYZ(at, v.x, v.y, v.z)
      color.copyAt(at, attr.color, i)
    }
  }
  const aim = (near ? new Vector3(-0.084, 0.86, 0.503) : new Vector3(-0.734, -0.58, 0.457)).normalize()
  const inward = near ? new Vector3(-1, -0.12, 0.39) : new Vector3(0.38, -1, -0.11)
  const edge = new Vector3().crossVectors(inward, aim).normalize()
  inward.crossVectors(aim, edge)
  return new Matrix4()
    .makeBasis(inward, aim, edge)
    .setPosition(...(near ? raised : [-0.222, 0.164, 0.108]))
    .multiply(inverse)
}

function study(w, a) {
  const { o, body, b } = a
  const g = (o.geometry = o.geometry.clone())
  g.sitter = body
  const hands = body.arms.map((arm) => palm(w, a, g, arm))
  const { position: p, normal, color, joints: j } = g.attributes
  const saved = normal.array.slice()
  const v = new Vector3(),
    c = new Vector3()
  for (let i = 0; i < p.count; i++) {
    const id = j.getX(i)
    if (id >= 3 && id <= 12 && j.getY(i) !== 2) continue
    v.fromBufferAttribute(p, i)
    c.fromBufferAttribute(color, i)
    if (id === 3) {
      chestnut(v.applyMatrix4(b[29]), c)
      v.applyMatrix4(b[28])
      j.setZ(i, 0)
    } else {
      if (id <= 2 || id === 19 || id === 22) back(v, c, body)
      if (id >= 19 && id <= 24) leg(v, c, id < 22 ? -1 : 1)
      const { x, y, z } = v
      const stroke =
        Math.sin(167 * x + 31 * z + 1.93 * Math.sin(24 * y - 12 * x)) * Math.cos(52 * y + 13 * z)
      c.multiplyScalar(0.991 + 0.019 * stroke + 0.011 * Math.cos(251 * y + 61 * x))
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
  return hands
}

export function sable(w, a) {
  const { o, b, body } = a
  o.name = 'Шатен с поднятой рукой у тёмного рога'
  o.position.x = -0.11
  o.rotation.x = -0.14
  o.scale.x = 1.19
  const hands = study(w, a)
  b[27].elements.splice(0, 8, 0.296, -0.18, -0.318, -0.146, 0.28, 0.59, -0.13, 0)
  b[30].fromArray([
    -0.21, -0.28, 0.33, 0.09, -0.315, 0.742, -0.266, 0.106, 0.18, 0, 0.13, -0.084, 0.058, -0.097, -0.17,
    -0.28,
  ])
  b[31].elements.splice(0, 7, 0.27, -0.14, -0.486, -0.16, 0.32, 0.23, 0.11)
  const period = 26.4
  a.character = {
    name: o.name,
    cue: [period, 14.38],
    voice: 'sigh',
    rate: 0.976,
    look: 0.39,
    pitch: 0.117,
    brace: 0.28,
    clutch: 0.21,
    breath: period / 6,
  }
  const waist = [body.hips, body.pelvis, 0]
  const [x, y, z] = body.face.origin,
    neck = [x, y - 0.108, z - 0.018]
  const shift = new Matrix4()
  let breath = 0,
    listen = 0,
    nod = 0,
    lift = 0
  a.elbowDirection = { '-1': [-0.35, -0.22, -1], 1: [0.64, -1, 0.43] }
  a.carry = (d, wrist, target) => {
    if (d < 0) {
      shift.copy(b[3]).invert()
      pivot(
        b[2],
        b[1],
        waist,
        -0.073 + 0.013 * breath + 0.043 * nod,
        -0.296 - 0.048 * listen,
        0.026 + 0.016 * lift,
        0,
        0.005 * breath
      )
      pivot(
        b[3],
        b[2],
        neck,
        0.085 + 0.25 * (a.pitch - 0.1) + 0.117 * nod,
        0.391 + 0.175 * a.yaw + 0.104 * listen,
        -0.032 - 0.032 * listen
      )
      shift.premultiply(b[3])
      for (let i = 4; i <= 12; i++) b[i].premultiply(shift)
      target.multiplyMatrices(b[1], hands[0])
    } else {
      pivot(
        shift,
        b[0],
        raised,
        -0.152 * lift + 0.027 * breath,
        -0.082 * listen,
        0.047 * lift,
        -0.012 * lift,
        0.032 * lift + 0.005 * breath,
        -0.017 * nod
      )
      target.multiplyMatrices(shift, hands[1])
    }
  }
  const act = a.update
  a.update = (actor, t, eye, distance) => {
    const beat = (t % period) - 13.1
    listen = pulse(beat, 0.09, 0.48, 1.49, 2.74)
    nod = pulse(beat, 0.36, 0.74, 0.84, 1.36) + 0.53 * pulse(beat, 1.38, 1.72, 1.94, 2.68)
    lift = pulse(beat, 0.21, 0.68, 1.11, 2.17)
    breath = Math.sin((2 * Math.PI * t) / a.character.breath + a.phase)
    act(actor, t, eye, distance)
    b[25].copy(b[15])
    pivot(b[26], b[18], body.arms[1].knuckle, 0, 0, -0.096 * nod + 0.039 * lift)
    for (const { d, thigh, knee, ankle } of body.legs) {
      pivot(shift, b[0], knee, d > 0 ? -0.228 : -0.293, 0, -d * 0.159)
      b[thigh + 1].premultiply(shift)
      b[thigh + 2].premultiply(shift)
      pivot(shift, b[0], ankle, 0.514 + 0.045 * nod)
      b[thigh + 2].multiply(shift)
    }
  }
}
