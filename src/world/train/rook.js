import { MathUtils, Matrix4, Vector3 } from 'three'
import { Model } from '../art.js'
import { hand } from '../people.js'
import { skins } from '../portrait.js'
import { pivot, pulse } from '../rig.js'

const { smoothstep } = MathUtils
const bell = (x) => Math.exp(-x * x)

// Rounded brown hair below the blue bird. Sweep the short waves behind
// the ears and darken their undersides where they turn into the nape.
function curls(p, c) {
  const { x, y, z } = p
  const angle = Math.atan2(x, z + 0.061)
  const comb = angle + 0.17 * y + 0.093 * Math.cos(7 * y + 2 * angle)
  const curl = Math.sin(17 * comb + Math.sin(4 * y))
  const neck = smoothstep(-y, 0.12, 0.86)
  const roll = bell((y - 0.27) / 0.52)
  const fringe = bell((y - 0.566) / 0.26) * smoothstep(z, 0.32, 0.669)
  const temple = bell((z - 0.072) / 0.31) * bell((y + 0.22) / 0.42)
  const swell = 0.108 * roll + 0.027 * curl - 0.128 * neck
  p.x += swell * x - 0.045 * fringe
  p.z += swell * (z + 0.061) + 0.157 * temple + 0.035 * fringe
  p.y += neck * (-0.666 - y + 0.069 * curl) * 0.79 - 0.107 * temple - 0.063 * fringe
  const streak = 0.038 * Math.cos(29 * comb - 1.9 * y) + 0.022 * Math.sin(54 * comb + 3 * y)
  const hue = 0.422 + 0.063 * y + 0.057 * curl + 0.34 * (c.x - 0.45) + streak - 0.035 * neck
  c.set(hue, 0.767 * hue + 0.012 * roll, 0.44 * hue + 0.026 * roll)
}

// Follow the curved spine from the fixed seat to the turned shoulder.
// The right blade draws inward and up, the left wraps around the ribs.
function back(p, c, body) {
  const k = Math.cos(body.theta),
    s = Math.sin(body.theta)
  const rise = p.y - body.pelvis
  const height = rise * k + p.z * s
  const t = MathUtils.clamp(height / (0.528 + p.x * body.dip), 0, 1)
  const dx = (p.x - 0.007 * Math.sin(t * 6.1)) / Math.cos(t * body.yaw)
  const h = height - t * dx * body.dip
  const rear = rise * s - p.z * k - dx * Math.sin(t * body.yaw) - 0.022 * Math.sin(5.31 * t)
  const x = Math.abs(dx)
  const mask = smoothstep(rear, 0.012, 0.079) * (1 - smoothstep(x, 0.161, 0.218))
  if (!mask) return
  const up = h + (dx < 0 ? -0.022 : 0.014)
  const u = x - (dx < 0 ? 0.076 : 0.108) - (up - 0.414) * (dx < 0 ? 0.42 : 0.13)
  const blade = bell(u / 0.047) * bell((up - 0.418) / 0.077)
  const ridge = bell((up - 0.469 - 0.36 * u) / 0.021) * bell((u - 0.021) / 0.06)
  const inner = bell((u + 0.034) / 0.016) * bell((up - 0.416) / 0.061)
  const fold = bell((up - 0.344 - 0.583 * u) / 0.021) * bell(u / 0.047)
  const spine = bell(dx / 0.017) * bell((h - 0.227) / 0.18)
  const sinew = bell((x - 0.03 - 0.069 * h) / 0.025) * bell((h - 0.225) / 0.143)
  const flank = bell((x - 0.113) / 0.039) * bell((h - 0.191 + 0.136 * dx) / 0.062)
  const crest = bell((h - 0.135 + 0.297 * (x - 0.077) + 0.08 * dx) / 0.023) * bell((x - 0.091) / 0.057)
  const hollow = bell((x - 0.044) / 0.016) * bell((h - 0.112) / 0.019)
  const seat = bell((x - 0.085) / 0.068) * bell((h - 0.029 - 0.117 * dx) / 0.074)
  const cleft = bell(x / 0.014) * bell((h - 0.027) / 0.06)
  const relief =
    mask *
    (0.008 * blade +
      0.005 * ridge -
      0.005 * fold -
      0.004 * spine +
      0.007 * sinew -
      0.006 * flank +
      0.006 * crest -
      0.004 * hollow +
      0.008 * seat -
      0.008 * cleft)
  p.y += s * relief
  p.z -= k * relief
  c.multiplyScalar(
    1 +
      mask *
        (0.085 * ridge +
          0.096 * inner -
          0.102 * fold -
          0.078 * spine +
          0.059 * sinew -
          0.085 * flank +
          0.074 * crest -
          0.09 * hollow +
          0.066 * seat -
          0.123 * cleft)
  )
  c.z += mask * (0.023 * blade - 0.024 * flank - 0.031 * seat)
}

function fingers(w, a, arm, g) {
  const { d, elbow, wrist, knuckle, finger } = arm
  const dir = new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  const inward = new Vector3(-d, 0, 0.18)
  inward
    .addScaledVector(dir, -inward.dot(dir))
    .normalize()
    .applyAxisAngle(dir, -0.07 * d)
  const frame = new Matrix4()
    .makeBasis(inward, dir, new Vector3().crossVectors(inward, dir))
    .setPosition(...wrist)
  const inverse = frame.clone().invert()
  const lifted = d < 0
  const m = new Model(w, a.u, a.v)
  hand(m, elbow, wrist, d, skins[a.k], false, lifted ? 1.09 : 0.69, -0.07)
  const { position: p, joints: j, color: c } = g.attributes
  const v = new Vector3()
  const thumb = new Vector3(0.006, 0.038, -0.023)
  const axis = new Vector3(0, 0, 1)
  let at = 0
  while (at < j.count && j.getY(at) !== finger) at++
  for (const [part, shape] of m.shapes.entries()) {
    const { position, color } = shape.attributes
    for (let i = 0; i < position.count; i++, at++) {
      v.fromBufferAttribute(position, i).applyMatrix4(inverse)
      if (lifted && part) {
        if (part <= 4) {
          const extension = smoothstep(v.y, 0.098, 0.166)
          v.x -= extension * (0.007 + 0.001 * part)
        } else {
          // An upright thumb, clear of the bird's feet.
          const spread = smoothstep(v.y, 0.02, 0.059)
          v.sub(thumb)
            .applyAxisAngle(axis, -0.781 * spread)
            .add(thumb)
          v.z -= 0.009 * spread
        }
      }
      j.setZ(at, 255 * smoothstep(v.y, 0.086, 0.148))
      v.applyMatrix4(frame)
      p.setXYZ(at, v.x, v.y, v.z)
      c.copyAt(at, color, i)
    }
  }
  const along = (lifted ? new Vector3(-0.049, 0.172, -1) : new Vector3(0.697, -0.642, -0.104)).normalize()
  const palm = lifted ? new Vector3(0, 1, 0.13) : new Vector3(-0.68, -1, 0.13)
  const edge = new Vector3().crossVectors(palm, along).normalize()
  palm.crossVectors(along, edge)
  const start = new Vector3(0.239, 0.134, 0.154)
  if (lifted) {
    a.perch = new Vector3(0.02, 0.06, 0).applyMatrix4(frame)
    start.set(-0.2856, 0.758, -0.5553).addScaledVector(along, -0.06).addScaledVector(palm, -0.02)
  }
  return new Matrix4().makeBasis(palm, along, edge).setPosition(start).multiply(inverse)
}

function study(w, a) {
  const { o, b, body } = a
  const g = (o.geometry = o.geometry.clone())
  g.sitter = body
  const hands = body.arms.map((arm) => fingers(w, a, arm, g))
  const { position, joints: j, color, normal } = g.attributes
  const saved = normal.array.slice()
  const p = new Vector3(),
    c = new Vector3()
  for (let i = 0; i < position.count; i++) {
    const id = j.getX(i)
    p.fromBufferAttribute(position, i)
    c.fromBufferAttribute(color, i)
    if (id === 3 && j.getY(i) === 2) {
      curls(p.applyMatrix4(b[29]), c)
      p.applyMatrix4(b[28])
      j.setZ(i, 0)
    } else if (id < 3 || id >= 13) {
      if (id < 3 || id === 19 || id === 22) back(p, c, body)
      const { x, y, z } = p
      const stroke =
        0.017 * Math.sin(193 * x + 52 * z + 1.8 * Math.cos(24 * y)) * Math.cos(49 * y - 26 * z)
      c.multiplyScalar(0.968 + stroke + 0.012 * Math.sin(201 * y - 71 * z + 19 * x))
      c.y *= 0.974
      c.z *= 0.932
    } else continue
    position.setXYZ(i, p.x, p.y, p.z)
    color.setXYZ(i, c.x, c.y, c.z)
  }
  g.computeVertexNormals()
  for (let i = 0; i < position.count; i++)
    if (j.getX(i) >= 3 && j.getX(i) <= 12 && j.getY(i) !== 2)
      normal.setXYZ(i, saved[i * 3], saved[i * 3 + 1], saved[i * 3 + 2])
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return hands
}

// Turn each segment about its own centreline. Sharing the twist between
// upper and lower arm keeps the elbow round when the palm turns upward.
function roll(start, end, angle) {
  const p = new Vector3(...start)
  const axis = new Vector3(...end).sub(p).normalize()
  const m = new Matrix4().makeRotationAxis(axis, angle)
  return m.setPosition(p.clone().sub(p.applyMatrix4(m)))
}

export function rook(w, a) {
  const { o, b, body } = a
  o.name = 'Всадник с сорокой на открытой ладони'
  o.position.x = -0.11
  o.scale.x = 1.19
  o.rotation.x = -0.13
  const hands = study(w, a)
  // Full cheek below a low brow, long nose and small, downturned mouth.
  b[27].elements.splice(0, 8, 0.47, -0.18, 0.01, -0.061, 0.22, 0.44, -0.08, 0)
  b[30].fromArray([
    0.024, -0.33, 0.37, 0.072, 0.126, 0.7, -0.45, -0.195, 0.16, 0, 0.07, -0.269, 0.032, 0.018, -0.23,
    -0.09,
  ])
  b[31].elements.splice(0, 7, 0.137, -0.16, -0.23, 0.05, -0.64, -0.35, 0.25)
  const period = 26.4
  a.character = {
    name: o.name,
    cue: [period, 16.24],
    voice: 'sigh',
    rate: 0.975,
    look: -0.35,
    pitch: 0.083,
    brace: 0.28,
    clutch: 0.19,
    breath: period / 6,
  }
  const waist = [body.hips, body.pelvis, 0]
  const [x, y, z] = body.face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const shift = new Matrix4()
  let call = 0,
    listen = 0,
    turn = 0,
    breath = 0,
    raise = 0
  a.elbowDirection = { [-1]: [-0.43, -1, -0.13], 1: [0.59, -0.23, 0.8] }
  a.carry = (d, wrist, target) => {
    if (d > 0) {
      target.multiplyMatrices(b[1], hands[1])
      return
    }
    shift.copy(b[3]).invert()
    const sigh = a.character.lip
    pivot(
      b[2],
      b[1],
      waist,
      0.063 + 0.014 * breath - 0.03 * call + 0.025 * sigh,
      -0.936 - 0.078 * turn + 0.037 * call,
      -0.123 + 0.013 * breath - 0.021 * listen,
      0,
      0.006 * breath - 0.009 * sigh
    )
    pivot(
      b[3],
      b[2],
      neck,
      0.197 + 0.23 * (a.pitch - 0.1) + 0.051 * sigh - 0.128 * listen - 0.051 * call,
      0.589 + 0.152 * a.yaw + 0.157 * call - 0.51 * turn,
      0.051 + 0.078 * listen - 0.036 * turn
    )
    shift.premultiply(b[3])
    for (let i = 4; i <= 12; i++) b[i].premultiply(shift)
    target.copy(hands[0])
    target.elements[13] += 0.006 * breath + 0.027 * raise - 0.01 * sigh
  }
  const rolls = body.arms.map(({ d, shoulder, elbow, wrist }) => [
    roll(shoulder, elbow, d < 0 ? 2.24 : 1.64),
    roll(elbow, wrist, d < 0 ? 2.74 : -0.8),
  ])
  const act = a.update
  a.update = (actor, t, eye, distance) => {
    const beat = t % period
    call = pulse(beat, 14.49, 14.94, 15.38, 16.35)
    listen = pulse(beat, 17.69, 18.06, 18.55, 19.32)
    turn = pulse(beat, 20.22, 20.83, 21.37, 22.66)
    raise = pulse(beat, 20.32, 20.71, 20.96, 21.81)
    breath = Math.sin((2 * Math.PI * t) / a.character.breath + a.phase)
    act(actor, t, eye, distance)
    for (const [i, { id, finger }] of body.arms.entries()) {
      b[id].multiply(rolls[i][0])
      b[id + 1].multiply(rolls[i][1])
      b[finger].copy(b[id + 2])
    }
    for (const { d, knee, ankle, thigh } of body.legs) {
      pivot(shift, b[0], knee, d < 0 ? -0.2 : -0.09, 0, -d * 0.194)
      b[thigh + 1].premultiply(shift)
      b[thigh + 2].premultiply(shift)
      pivot(shift, b[0], ankle, 0.364 + 0.036 * call)
      b[thigh + 2].multiply(shift)
    }
  }
}
