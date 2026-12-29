import { Matrix4, Vector3, MathUtils } from 'three'
import { Model } from '../art.js'
import { hand } from '../people.js'
import { skins } from '../portrait.js'
import { pivot, pulse } from '../rig.js'

const { smoothstep } = MathUtils
const bell = (x) => Math.exp(-x * x)

// The russet underlayer is visible in the short points at the nape.
// Long, almost vertical highlights turn back just above the cheek.
function locks(v, c) {
  const { x, y, z } = v
  const a = Math.atan2(x, z + 0.06)
  const side = 1 - smoothstep(z, 0.1, 0.56)
  const tip = smoothstep(-y, 0.16, 0.98)
  const sweep = a + 0.091 * y + 0.042 * Math.sin(6 * a + 3 * y)
  const ridge = Math.cos(26 * sweep + 1.09 * Math.sin(4 * y))
  const crown = bell((y - 0.23) / 0.56)
  const temple = bell((z - 0.063) / 0.27) * bell((y + 0.22) / 0.48)
  const roll = 0.056 * crown - 0.168 * tip + 0.016 * ridge
  v.x *= 1 + roll
  v.z += (z + 0.06) * roll + 0.16 * temple + 0.081 * tip
  v.y +=
    tip * (-0.799 - y + 0.112 * Math.abs(x) + 0.033 * Math.cos(15 * sweep)) * 0.86 - 0.062 * side * temple
  const glint = 0.044 * ridge + 0.022 * Math.sin(57 * sweep - 3 * y) + 0.019 * Math.cos(9 * a + 5 * y)
  const ochre = 0.556 + 0.071 * y + 0.033 * temple - 0.047 * tip + glint + 0.23 * (c.x - 0.43)
  c.set(ochre, 0.801 * ochre + 0.012 * crown, 0.459 * ochre + 0.019 * crown)
}

// Work along the spine, undoing its forward slope and the turn of the
// ribs. On the near side the blade rides high over the bent arm.
function back(v, c, body) {
  const { x, y, z } = v,
    k = Math.cos(body.theta),
    s = Math.sin(body.theta)
  const height = (y - body.pelvis) * k + z * s
  const t = MathUtils.clamp(height / (0.528 + x * body.dip), 0, 1)
  const dx = (x - 0.007 * Math.sin(6.1 * t)) / Math.cos(t * body.yaw)
  const h = height - t * dx * body.dip
  const rear = (y - body.pelvis) * s - k * z - dx * Math.sin(body.yaw * t) - 0.022 * Math.sin(t * 5.31)
  const side = Math.abs(dx)
  const fade = smoothstep(rear, 0.015, 0.08) * (1 - smoothstep(side, 0.156, 0.219))
  if (!fade) return
  const up = h + (x > 0 ? -0.016 : 0.009)
  const u = side - 0.091 - (up - 0.428) * (x > 0 ? 0.29 : 0.16)
  const scapula = bell(u / 0.052) * bell((up - 0.424) / 0.078)
  const edge = bell((u + 0.034) / 0.015) * bell((up - 0.419) / 0.063)
  const fold = bell((up - 0.344 - 0.48 * u) / 0.022) * bell(u / 0.049)
  const ridge = bell((up - 0.476 - 0.39 * u) / 0.023) * bell((side - 0.12) / 0.058)
  const spine = bell(side / 0.016) * bell((h - 0.245) / 0.172)
  const loin = bell((side - 0.028 - 0.052 * h) / 0.026) * bell((h - 0.23) / 0.15)
  const flank = bell((side - 0.107) / 0.041) * bell((h - 0.201) / 0.079)
  const crest = bell((h - 0.127 + 0.29 * (side - 0.068)) / 0.027) * bell((side - 0.091) / 0.067)
  const hollow = bell((side - 0.047) / 0.017) * bell((h - 0.106) / 0.018)
  const seat = bell((side - 0.078) / 0.062) * bell((h - 0.016 - 0.074 * dx) / 0.075)
  const crease = bell(side / 0.016) * bell((h - 0.015) / 0.058)
  const under = bell((h + 0.065 - 0.19 * side) / 0.017) * bell((side - 0.094) / 0.077)
  const relief =
    fade *
    (0.009 * scapula +
      0.004 * ridge -
      0.005 * fold -
      0.004 * spine +
      0.006 * loin -
      0.008 * flank +
      0.006 * crest -
      0.004 * hollow +
      0.012 * seat -
      0.009 * crease -
      0.003 * under)
  v.z -= k * relief
  v.y += s * relief
  const glaze =
    0.087 * edge +
    0.091 * ridge -
    0.092 * fold -
    0.072 * spine +
    0.06 * loin -
    0.08 * flank +
    0.083 * crest -
    0.065 * hollow +
    0.073 * seat -
    0.139 * crease -
    0.089 * under
  c.multiplyScalar(1 + fade * glaze)
  c.z += fade * (0.023 * scapula - 0.033 * seat - 0.018 * flank)
}

// Bring the knees down and back. Continue the displacement through the
// ankle and its pivot, without altering the shared rider skeleton.
function settle(v) {
  const along = 0.335 * (Math.abs(v.x) - 0.092) - 0.258 * (v.y - 0.1) + 0.315 * v.z
  const amount = smoothstep(along, 0.063, 0.288) * smoothstep(Math.abs(v.x), 0.17, 0.296)
  v.z -= 0.108 * amount
  v.y -= 0.067 * amount
  return v
}
function leg(v, c, d) {
  const { x, y, z } = v
  const side = x * d
  const quad = bell((side - 0.317) / 0.079) * bell((y - 0.008) / 0.07) * bell((z - 0.248) / 0.076)
  const shin = bell((z - 0.368 - 0.577 * (y + 0.158)) / 0.029) * bell((y + 0.312) / 0.152)
  const calf = bell((z - 0.155 - 0.63 * (y + 0.29)) / 0.066) * bell((y + 0.292) / 0.078)
  const tendon = bell((side - 0.514) / 0.022) * bell((y + 0.452) / 0.077)
  const ankle = bell((side - 0.542) / 0.018) * bell((y + 0.534) / 0.023)
  const heel = bell(z / 0.034) * bell((y + 0.565) / 0.041)
  const arch = bell((z - 0.121) / 0.033) * bell((y + 0.588) / 0.029)
  v.z += 0.007 * quad + 0.004 * shin - 0.01 * calf - 0.004 * heel
  v.x += d * (0.003 * ankle - 0.003 * tendon)
  v.y += 0.004 * arch
  c.multiplyScalar(
    1 +
      0.064 * quad +
      0.073 * shin +
      0.068 * calf +
      0.056 * tendon +
      0.087 * ankle +
      0.044 * heel -
      0.092 * arch
  )
  c.y *= 1 - 0.035 * ankle - 0.027 * heel
}

function rest({ wrist, knuckle, d }) {
  const axis = new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  const palm = new Vector3(-d, 0, 0.18)
  palm
    .addScaledVector(axis, -palm.dot(axis))
    .normalize()
    .applyAxisAngle(axis, -0.07 * d)
  return new Matrix4()
    .makeBasis(palm, axis, new Vector3().crossVectors(palm, axis))
    .setPosition(...wrist)
    .invert()
}

function support(arm) {
  const near = arm.d > 0
  const aim = (near ? new Vector3(0.745, -0.672, -0.06) : new Vector3(0.19, -0.722, 0.71)).normalize()
  const inward = near ? new Vector3(-0.72, -1, 0.21) : new Vector3(0.22, -1, -0.8)
  const edge = new Vector3().crossVectors(inward, aim).normalize()
  inward.crossVectors(aim, edge)
  const wrist = near ? [0.23, 0.146, 0.122] : [-0.126, 0.137, 0.444]
  return new Matrix4()
    .makeBasis(inward, aim, edge)
    .setPosition(...wrist)
    .multiply(rest(arm))
}

function study(w, a) {
  const { o, b, body } = a
  const g = (o.geometry = o.geometry.clone())
  g.sitter = body
  const { position: p, joints: j, color, normal } = g.attributes
  const saved = normal.array.slice()
  const v = new Vector3(),
    c = new Vector3()
  // Both palms are open. Keep the topology and the original finger slots.
  for (const { d, elbow, wrist, finger } of body.arms) {
    const m = new Model(w, a.u, a.v)
    hand(m, elbow, wrist, d, skins[a.k], false, d > 0 ? 0.81 : 1.04, -0.07)
    let at = 0
    while (at < j.count && j.getY(at) !== finger) at++
    for (const { attributes } of m.shapes)
      for (let i = 0; i < attributes.position.count; i++, at++) {
        p.copyAt(at, attributes.position, i)
        color.copyAt(at, attributes.color, i)
      }
  }
  for (let i = 0; i < p.count; i++) {
    const id = j.getX(i)
    if (id >= 3 && id <= 12 && j.getY(i) !== 2) continue
    v.fromBufferAttribute(p, i)
    c.fromBufferAttribute(color, i)
    if (id === 3) {
      locks(v.applyMatrix4(b[29]), c)
      v.applyMatrix4(b[28])
      j.setZ(i, 0)
    } else {
      if (id <= 2 || id === 19 || id === 22) back(v, c, body)
      if (id >= 19 && id <= 24) {
        leg(v, c, id < 22 ? -1 : 1)
        settle(v)
      }
      const { x, y, z } = v
      const stroke =
        Math.cos(193 * x + 48 * z + 2 * Math.sin(32 * y - 15 * x)) * Math.sin(53 * y + 22 * z)
      c.multiplyScalar(0.984 + 0.017 * stroke + 0.009 * Math.sin(213 * y + 61 * x - 25 * z))
    }
    p.setXYZ(i, v.x, v.y, v.z)
    color.setXYZ(i, c.x, c.y, c.z)
  }
  g.computeVertexNormals()
  for (let i = 0; i < p.count; i++)
    if (j.getX(i) >= 3 && j.getX(i) <= 12 && j.getY(i) !== 2)
      normal.setXYZ(i, saved[i * 3], saved[i * 3 + 1], saved[i * 3 + 2])
  g.computeBoundingSphere()
  g.computeBoundingBox()
}

export function boughRider(w, a) {
  const seated = (p) => settle(new Vector3(...p)).toArray()
  const legs = a.body.legs.map((leg) => ({ ...leg, knee: seated(leg.knee), ankle: seated(leg.ankle) }))
  a.body = { ...a.body, legs }
  const { o, b, body } = a
  o.name = 'Светловолосый всадник за белым ветвистым рогом'
  o.position.x = -0.11
  o.rotation.x = -0.15
  o.scale.x = 1.19
  study(w, a)
  // A narrow eye, broad high forehead, small lips and straight bridge.
  b[27].elements.splice(0, 8, 0.39, -0.274, -0.225, -0.091, 0.39, 0.53, -0.21, 0)
  b[30].fromArray([
    -0.16, -0.24, 0.29, 0.149, -0.24, 0.86, -0.34, 0.08, 0.12, 0, 0.14, -0.121, 0.031, -0.08, -0.27,
    -0.31,
  ])
  b[31].elements.splice(0, 7, 0.144, -0.22, -0.48, -0.178, 0.26, 0.15, 0.11)
  const period = 26.4
  a.character = {
    name: o.name,
    cue: [period, 8.43],
    voice: 'sigh',
    rate: 0.94,
    look: 0.36,
    pitch: -0.119,
    brace: 0.32,
    clutch: 0.26,
    breath: period / 6,
  }
  const waist = [body.hips, body.pelvis, 0]
  const [x, y, z] = body.face.origin,
    neck = [x, y - 0.108, z - 0.018]
  const hands = body.arms.map(support)
  const shift = new Matrix4()
  const contact = new Vector3(-0.0448, 0.0106, 0.55)
  const point = new Vector3(),
    offset = new Vector3(),
    end = new Vector3()
  let breath = 0,
    release = 0,
    turn = 0,
    lift = 0
  // Keep the far elbow outside the chest and the shoulder above the
  // withers. Counter the lean at the neck so the gaze stays level.
  a.elbowDirection = { '-1': [-1, 0.2, 0.55], 1: [0.34, 0, 0.89] }
  a.carry = (d, wrist, target) => {
    if (d < 0) {
      shift.copy(b[3]).invert()
      pivot(
        b[2],
        b[1],
        waist,
        0.123 + 0.79 * lift + 0.013 * breath + 0.044 * release,
        -0.236 + 0.031 * turn,
        -0.017 - 0.014 * release,
        0,
        0.006 * breath - 0.004 * release
      )
      pivot(
        b[3],
        b[2],
        neck,
        0.077 + 0.26 * (a.pitch - 0.1) + 0.068 * release,
        0.257 + 0.149 * a.yaw + 0.091 * turn,
        0.031 - 0.029 * release
      )
      shift.premultiply(b[3])
      for (let i = 4; i <= 12; i++) b[i].premultiply(shift)
      target.copy(hands[0])
      // The contact patch on the withers is weighted between the two
      // neck joints. Remove the barrel motion already carried by the seat.
      const bones = a.mount?.b
      if (bones && a.seat) {
        shift.compose(a.seat, a.lean, o.scale)
        point.copy(contact).applyMatrix4(shift)
        offset.copy(point).applyMatrix4(bones[2]).lerp(end.copy(point).applyMatrix4(bones[3]), 0.307)
        offset.applyMatrix4(shift.premultiply(bones[1]).invert()).sub(contact)
        target.setPosition(end.setFromMatrixPosition(target).add(offset))
      }
    } else target.multiplyMatrices(b[1], hands[1])
  }
  const act = a.update
  a.update = (actor, t, eye, distance) => {
    const beat = t % period
    lift = a.mount?.b?.[1].elements[1] ?? 0
    turn = pulse(beat, 7.19, 7.92, 8.58, 9.63)
    release = pulse(beat, 8.37, 8.91, 9.17, 10.12)
    breath = Math.sin((2 * Math.PI * t) / a.character.breath + a.phase)
    act(actor, t, eye, distance)
    b[25].copy(b[15])
    b[26].copy(b[18])
    for (const { thigh, knee, ankle, d } of body.legs) {
      pivot(shift, b[0], knee, d > 0 ? -0.07 : -0.04, 0, -d * 0.226)
      b[thigh + 1].premultiply(shift)
      b[thigh + 2].premultiply(shift)
      pivot(shift, b[0], ankle, 0.386 + 0.036 * release)
      b[thigh + 2].multiply(shift)
    }
  }
}
