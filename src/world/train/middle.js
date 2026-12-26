import { MathUtils, Matrix4, Vector3 } from 'three'
import { pivot, pulse } from '../rig.js'

const bell = (x) => Math.exp(-x * x)
const { smoothstep } = MathUtils

// A round, pale crop. The front edge slopes back from the brow,
// the long strokes at the temple tuck in behind the jaw.
function crop(v, tint) {
  const { x, y, z } = v
  const a = Math.atan2(x, z + 0.06)
  const strand = 31 * a + 1.8 * y + 0.71 * Math.sin(6 * a - 4 * y)
  const tip = smoothstep(-y, 0.23, 0.92)
  const crown = bell((y - 0.18) / 0.61)
  const side = smoothstep(0.58 - z, 0.07, 0.4)
  const roll = 0.078 * crown - 0.208 * tip + 0.013 * Math.sin(strand)
  v.x *= 1 + roll
  v.z += side * ((z + 0.06) * roll + 0.116 * tip + 0.081 * bell((z - 0.11) / 0.32) * bell(y / 0.49))
  v.y +=
    tip *
      (-0.675 - y + 0.135 * Math.abs(x) + 0.155 * bell((z + 0.92) / 0.27) + 0.017 * Math.cos(strand)) -
    0.06 * side * bell((y + 0.05) / 0.38)
  const luster =
    0.041 * Math.cos(strand) + 0.031 * Math.sin(2.37 * strand) + 0.025 * Math.cos(9 * a + 4 * y)
  const gold = 0.62 + 0.06 * y - 0.051 * tip + 0.31 * (tint.x - 0.53) + luster
  tint.set(gold, gold * 0.823 + 0.012 * crown, gold * 0.516 + 0.02 * crown)
}

// Follow the rising shoulder on the turned side. The inner borders
// of the blades end above the two long planes flanking the spine.
function relief(v, tint, body) {
  const c = Math.cos(body.theta),
    s = Math.sin(body.theta)
  const y = v.y - body.pelvis
  const height = c * y + s * v.z
  const t = MathUtils.clamp(height / (0.528 + body.dip * v.x), 0, 1)
  const dx = (v.x - 0.007 * Math.sin(6.1 * t)) / Math.cos(t * body.yaw)
  const rear = s * y - c * v.z - dx * Math.sin(t * body.yaw) - 0.022 * Math.sin(5.31 * t)
  const x = Math.abs(dx)
  const mask = smoothstep(rear, 0.009, 0.081) * (1 - smoothstep(x, 0.159, 0.216))
  if (!mask) return
  const h = height - dx * body.dip * t
  const u = h + (dx < 0 ? -0.018 : 0.009)
  const wing = x - 0.09 - 0.245 * (u - 0.415)
  const blade = bell(wing / 0.049) * bell((u - 0.428) / 0.081)
  const rim = bell((wing + 0.032) / 0.016) * bell((u - 0.416) / 0.063)
  const lower = bell((u - 0.346 - 0.51 * wing) / 0.025) * bell(wing / 0.045)
  const ridge = bell((u - 0.532 + 0.24 * x) / 0.023) * bell((x - 0.113) / 0.074)
  const cord = bell((x - 0.019 - 0.082 * h) / 0.024) * bell((h - 0.216) / 0.163)
  const recess = bell((x - 0.109) / 0.051) * bell((h - 0.202) / 0.086)
  const crest = bell((h - 0.121 + 0.38 * (x - 0.082)) / 0.026) * bell((x - 0.092) / 0.067)
  const dimple = bell((x - 0.049) / 0.016) * bell((h - 0.114) / 0.018)
  const hip = bell((x - 0.084) / 0.059) * bell((h - 0.029 - 0.102 * dx) / 0.072)
  const depth =
    mask *
    (0.006 * blade +
      0.003 * ridge -
      0.004 * lower +
      0.005 * cord -
      0.007 * recess +
      0.004 * crest -
      0.003 * dimple +
      0.005 * hip)
  v.y += s * depth
  v.z -= c * depth
  const grain = Math.cos(155 * dx + 2 * Math.sin(h * 24 + dx * 9)) * Math.sin(58 * h + 13 * dx)
  const shade =
    0.091 * lower + 0.106 * recess + 0.087 * dimple + 0.074 * bell(x / 0.015) * bell((h - 0.266) / 0.19)
  const light = 0.086 * rim + 0.102 * ridge + 0.041 * cord + 0.067 * crest + 0.062 * hip + 0.025 * grain
  tint.multiplyScalar(1 + mask * (light - shade))
  tint.z += mask * (0.022 * blade - 0.027 * hip - 0.017 * recess)
}

function study(w, { o, b, body }) {
  const g = (o.geometry = o.geometry.clone())
  g.sitter = body
  const { position: p, joints: j, color, normal } = g.attributes
  const v = new Vector3(),
    tint = new Vector3()
  const original = normal.array.slice()
  for (let i = 0; i < p.count; i++) {
    const id = j.getX(i)
    const hair = id === 3 && j.getY(i) === 2
    if (!hair && id !== 1 && id !== 2 && id !== 19 && id !== 22) continue
    v.fromBufferAttribute(p, i)
    tint.fromBufferAttribute(color, i)
    if (hair) {
      crop(v.applyMatrix4(b[29]), tint)
      v.applyMatrix4(b[28])
      j.setZ(i, 0)
    } else relief(v, tint, body)
    p.setXYZ(i, v.x, v.y, v.z)
    color.setXYZ(i, tint.x, tint.y, tint.z)
  }
  g.computeVertexNormals()
  for (let i = 0; i < p.count; i++) {
    if (j.getX(i) >= 3 && j.getX(i) <= 12 && j.getY(i) !== 2)
      normal.setXYZ(i, original[3 * i], original[3 * i + 1], original[3 * i + 2])
  }
  g.computeBoundingBox()
  g.computeBoundingSphere()
}

function hand({ wrist, knuckle, d }) {
  const along = new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  const palm = new Vector3(-d, 0, 0.18)
  palm
    .addScaledVector(along, -palm.dot(along))
    .normalize()
    .applyAxisAngle(along, -0.07 * d)
  const edge = new Vector3().crossVectors(palm, along)
  const rest = new Matrix4()
    .makeBasis(palm, along, edge)
    .setPosition(...wrist)
    .invert()
  const aim = (d < 0 ? new Vector3(-1, 0.44, 0.01) : new Vector3(-0.53, -0.65, -0.54)).normalize()
  const inward = d < 0 ? new Vector3(0.2, 1, 0.21) : new Vector3(-1, -1, 0.32)
  const side = new Vector3().crossVectors(inward, aim).normalize()
  inward.crossVectors(aim, side)
  // The supporting fingertips follow the falling slope behind the left hip.
  const end = d < 0 ? new Vector3(-0.56, 0.43, -0.087) : new Vector3(0.233, 0.0646, -0.09)
  return new Matrix4().makeBasis(inward, aim, side).setPosition(end).multiply(rest)
}

export function middle(w, a) {
  const { o, b, body } = a
  o.name = 'Светловолосый всадник под синей рыбой'
  o.position.x = -0.11
  o.rotation.x = -0.152
  o.scale.x = 1.21
  study(w, a)
  // A long straight bridge above a small mouth and pointed chin.
  b[27].elements.splice(0, 8, 0.31, -0.26, -0.22, -0.12, 0.13, 0.52, -0.13, 0)
  b[30].fromArray([
    -0.27, -0.28, 0.22, 0.18, -0.32, 0.72, -0.37, 0.16, 0.07, 0, -0.16, -0.11, 0.07, -0.18, -0.17, -0.23,
  ])
  b[31].elements.splice(0, 7, 0.11, -0.36, -0.46, -0.03, 0.04, 0.08, 0.19)
  const period = 28.6
  a.character = {
    name: o.name,
    cue: [period, 13.02],
    voice: 'chuckle',
    rate: 1.034,
    look: -0.68,
    pitch: -0.18,
    brace: 0.36,
    clutch: 0.26,
    breath: period / 7,
  }
  const hands = body.arms.map(hand)
  const waist = [body.hips, body.pelvis, 0]
  const [x, y, z] = body.face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const shift = new Matrix4()
  let breath = 0,
    listen = 0,
    answer = 0,
    nod = 0
  a.elbowDirection = { '-1': [0.58, -1, -0.79], 1: [1, -0.1, -0.52] }
  a.carry = (d, wrist, target) => {
    if (d < 0) {
      // Move both sockets before the first arm is solved. Carry the
      // eyelids and speaking mouth through the same turn as the head.
      shift.copy(b[3]).invert()
      const laugh = a.character.lip
      pivot(
        b[2],
        b[1],
        waist,
        -0.115 + 0.014 * breath + 0.059 * laugh,
        -0.515 + 0.037 * listen - 0.058 * answer,
        -0.035 - 0.022 * laugh,
        0,
        0.005 * breath + 0.008 * laugh
      )
      pivot(
        b[3],
        b[2],
        neck,
        0.012 + 0.27 * (a.pitch - 0.1) + 0.078 * nod - 0.084 * laugh,
        -1.147 + 0.17 * a.yaw + 0.145 * listen - 0.072 * answer,
        -0.026 - 0.055 * answer
      )
      shift.premultiply(b[3])
      for (let i = 4; i <= 12; i++) b[i].premultiply(shift)
      target.copy(hands[0])
    } else target.copy(hands[1])
  }
  const act = a.update
  a.update = (actor, t, eye, distance) => {
    const beat = t % period
    listen = pulse(beat, 11.42, 11.83, 12.14, 12.79)
    answer = pulse(beat, 14.82, 15.11, 15.86, 16.72)
    nod = pulse(beat, 15.24, 15.49, 15.58, 16.09)
    breath = Math.sin((t * 2 * Math.PI) / a.character.breath + a.phase)
    act(actor, t, eye, distance)
    for (const { d, thigh, knee, ankle } of body.legs) {
      pivot(shift, b[0], knee, d < 0 ? -0.32 : -0.26, 0, -d * 0.083)
      b[thigh + 1].premultiply(shift)
      b[thigh + 2].premultiply(shift)
      pivot(shift, b[0], ankle, 0.65 + 0.043 * nod)
      b[thigh + 2].multiply(shift)
    }
  }
}
