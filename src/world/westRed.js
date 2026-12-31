import { MathUtils, Matrix4, Sphere, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { expression } from './acting.js'
import { Model } from './art.js'
import { fairShoulders } from './fairShoulders.js'
import { palmTarget } from './lawnSupports.js'
import { person, sitterPigment } from './people.js'
import { pivot, pulse } from './rig.js'
import { rings } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const u = 535.6875,
  v = 432.125,
  altitude = 4.58,
  scale = 1.67,
  period = 16.4,
  exhaleAt = 5.82
const vec = (p) => new Vector3(...p)
const local = (p) => vec(p).divideScalar(scale)
const bell = (x) => Math.exp(-x * x)

// The red wall is low in front of the thighs and rises to the narrow
// point on the right. At the back its lower edge leaves room for the face.
function redShell(w) {
  const m = new Model(w, u, v, 'Красная оболочка на макушке птицы')
  const red = color(0x893018),
    clay = color(0xaf5831),
    umber = color(0x4f281d),
    inside = color(0x6b3426)
  const n = w.cpu ? 64 : 112,
    divisions = w.cpu ? 22 : 38
  const courses = []
  for (let i = 0; i <= divisions; i++) courses.push([i / divisions, 0])
  courses.push([1.01, -0.016])
  for (let i = divisions; i >= 0; i--) courses.push([i / divisions, -0.038])
  courses.push([-0.012, -0.016], [0, 0])
  rings(
    m,
    courses.length,
    n,
    (i, a) => {
      const [t, inset] = courses[i]
      const side = Math.sin(a),
        front = Math.cos(a),
        rear = Math.max(0, -front)
      const right = bell((side - 0.89) / 0.19)
      const window = bell((side + 0.25) / 0.44) * rear ** 3
      const leftExit = bell((side + 0.96) / 0.2) * bell((front - 0.19) / 0.82)
      const rightExit = bell((side - 0.87) / 0.25) * bell((front - 0.01) / 0.74)
      const lower = 0.051 + 0.43 * rear + 0.14 * window + 0.66 * leftExit + 0.66 * rightExit
      const gripCut = bell((side - 0.68) / 0.23) * Math.max(0, front)
      const point = bell((side - 0.94) / 0.13) * bell((front - 0.36) / 0.34)
      const upper = 1.169 + 0.047 * rear - 0.048 * side + 0.21 * point + 0.019 * Math.sin(5 * a)
      const width =
        0.285 +
        0.218 * Math.sin(Math.PI * t * 0.59) +
        0.27 * rear +
        0.09 * Math.abs(side) ** 5 * Math.sin(Math.PI * t) +
        0.19 * Math.max(leftExit, rightExit) * (1 - t) ** 2
      const depth = 0.25 + 0.33 * Math.sin(Math.PI * t * 0.58) + (0.53 - 0.29 * t) * rear
      const wave = 0.008 * Math.sin(3 * a + 5 * t) + 0.005 * Math.sin(9 * a - 3 * t)
      return [
        -0.039 - 0.041 * t + (width + wave + inset) * side,
        MathUtils.lerp(lower, upper, t),
        0.007 +
          0.067 * t +
          (depth + wave + inset) * front -
          0.16 * right * (1 - t) -
          0.19 * gripCut * bell((t - 0.34) / 0.21),
      ]
    },
    (_x, y, z, i) => {
      const a = (TAU * (i % n)) / n
      const row = Math.floor(i / n)
      const brush = 0.044 * Math.sin(15 * a - 5 * y) * Math.sin(24 * y + 8 * a)
      const light = clamp(0.12 + 0.21 * z + 0.075 * Math.sin(6 * a - 4 * y) + brush)
      const pigment = red.clone().lerp(clay, light)
      pigment.lerp(umber, 0.54 * (1 - MathUtils.smoothstep(y, 0.07, 0.42)))
      if (row > divisions + 1) pigment.lerp(inside, 0.66)
      if (row >= divisions && row <= divisions + 2) pigment.lerp(clay, 0.16)
      return pigment
    }
  )

  // The shallow sole conforms to the raised edge of the bird's crown.
  // Its thick inner part continues as a saddle under the shoulder girdle.
  const saddle = [
    [0.004, 0.003, 0, 0],
    [0.51, 0.016, 0, 0],
    [0.86, 0.036, 0, 0],
    [1, 0.048, 0, 0],
    [0.9, 0.095, 0, 0.029],
    [0.79, 0.154, -0.014, 0.03],
    [0.62, 0.236, -0.031, 0.029],
    [0.43, 0.324, -0.052, 0.025],
    [0.27, 0.403, -0.092, 0.013],
    [0.004, 0.428, -0.107, 0.015],
  ]
  rings(
    m,
    saddle.length,
    n,
    (i, a) => {
      const [r, y, x, z] = saddle[i]
      return [x + 0.271 * r * Math.sin(a), y + 0.008 * r * Math.sin(2 * a), z + 0.249 * r * Math.cos(a)]
    },
    (_x, y, z) => umber.clone().lerp(inside, 0.4 + 0.31 * y + 0.15 * z)
  )
  const wallTriangles = m.shapes[0].index.count / 3
  const shell = m.place(1, 0, 0, altitude)
  shell.userData.wallTriangles = wallTriangles
  return shell
}

function frame(origin, along, forward) {
  const y = along.clone().normalize()
  const x = new Vector3().crossVectors(y, forward).normalize()
  const z = new Vector3().crossVectors(x, y)
  return new Matrix4().makeBasis(x, y, z).setPosition(origin)
}

function poleFrame(start, end, across) {
  const along = end.clone().sub(start)
  return frame(start, along, new Vector3().crossVectors(across, along))
}

function limb(id, from, through, to) {
  const start = vec(from),
    joint = vec(through),
    tip = vec(to)
  const across = joint.clone().sub(start).cross(tip.clone().sub(joint)).normalize()
  return {
    id,
    start,
    tip,
    upper: start.distanceTo(joint),
    lower: joint.distanceTo(tip),
    bindUpper: poleFrame(start, joint, across).invert(),
    bindLower: poleFrame(joint, tip, across).invert(),
  }
}

function bend(start, end, pole, upper, lower) {
  const axis = end.clone().sub(start)
  const span = axis.length()
  axis.divideScalar(span)
  const along = (upper ** 2 - lower ** 2 + span ** 2) / (2 * span)
  return start
    .clone()
    .addScaledVector(axis, along)
    .addScaledVector(
      pole.clone().addScaledVector(axis, -pole.dot(axis)).normalize(),
      Math.sqrt(Math.max(0, upper ** 2 - along ** 2))
    )
}

function fitLimb(b, l, parent, target, pole, ratio = 1, brace) {
  const start = l.start.clone().applyMatrix4(parent)
  const end = l.tip.clone().applyMatrix4(target)
  const elbow = brace ?? bend(start, end, pole, l.upper * ratio, l.lower * ratio)
  const across = elbow.clone().sub(start).cross(end.clone().sub(elbow)).normalize()
  const length = new Vector3(1, start.distanceTo(elbow) / l.upper, 1)
  b[l.id]
    .copy(poleFrame(start, elbow, across))
    .scale(length)
    .multiply(l.bindUpper)
  b[l.id + 1]
    .copy(poleFrame(elbow, end, across))
    .scale(length.setY(elbow.distanceTo(end) / l.lower))
    .multiply(l.bindLower)
  b[l.id + 2].copy(target)
}

export function westRed(w) {
  const o = person(w, u, v, scale, 0, 'stand', 1, altitude, 0, 0, false)
  const a = o.actor
  o.name = 'Перевёрнутая фигура в красной оболочке'
  o.scale.setScalar(scale)
  o.boundingSphere = new Sphere(local([0, 1.02, 0]), 1.47 / scale)
  a.carrier = true
  const shell = redShell(w)
  o.shell = shell
  const { b } = a
  const body = { ...a.body, face: { ...a.body.face } }
  a.body = body
  const { face } = body
  Object.assign(face, {
    voice: ['sigh', 4.1, 0.041, period, 0.97],
    breathPeriod: period,
    breathAt: exhaleAt + 0.29,
  })
  const pigment = sitterPigment(w, o)
  o.geometry.sitter = body
  const { joints, position } = o.geometry.attributes
  for (let i = 0; i < pigment.count; i++) {
    const bone = joints.getX(i)
    // The far elbow rests against the sloping crown. Round the pad
    // below the ulna, leaving the wrist and the grip on the rim fixed.
    if (bone === 17 && body.nativeSkin) {
      const [x, y, z] = body.arms[1].elbow
      const pad =
        bell((position.getY(i) - y + 0.017) / 0.055) *
        bell((position.getX(i) - x + 0.039) / 0.026) *
        bell((position.getZ(i) - z + 0.022) / 0.031)
      position.setX(i, position.getX(i) - 0.0017 * pad)
      position.setZ(i, position.getZ(i) - 0.0008 * pad)
    }
    const far = bone >= 19 && bone <= 21
    const shade = far ? 0.79 : 1
    pigment.setXYZ(
      i,
      pigment.getX(i) * shade,
      pigment.getY(i) * shade * 0.97,
      pigment.getZ(i) * shade * 0.91
    )
  }

  const pelvis = [body.hips, body.pelvis, 0]
  const nape = [face.origin[0], face.origin[1] - 0.105, face.origin[2] - 0.029]
  b[1].makeRotationX(-2.67).multiply(new Matrix4().makeRotationY(-0.038))
  b[1].setPosition(local([-0.036, 1.193, 0.271]).sub(vec(pelvis).applyMatrix4(b[1])))
  const arms = body.arms.map((p) => limb(p.id, p.shoulder, p.elbow, p.wrist))
  const legs = body.legs.map((p) => limb(p.thigh, p.hip, p.knee, p.ankle))
  const hand = [
    palmTarget(
      body.arms[0],
      0.26,
      local([-0.3217, -0.3238, 0.3885]).toArray(),
      [-0.3614, -0.82, w.cpu ? -0.3505 : -0.291],
      [0.63, 0.18, -0.76]
    ),
    palmTarget(
      body.arms[1],
      0.51,
      local([0.318, 0.294, 0.361]).toArray(),
      [-0.31, 0.94, -0.18],
      [-0.61, 0.04, -0.79]
    ),
  ]
  // The cheek-side forearm passes in front of the crest. The socket
  // and humerus are inside the opening, while the palm stays on the cheek.
  const cheekElbow = local([-0.475, 0.27, 0.39])
  const farElbowPole = vec([0.5371, -1, 0.4067])
  const ankle = [local([-0.151, 2.244, -0.261]), local([-0.078, 2.268, 0.204])]
  const toe = [vec([0.78, 0.61, -0.11]), vec([0.79, 0.6, 0.12])]
  const instep = [vec([-0.6, 0.76, -0.23]), vec([-0.59, 0.77, 0.23])]
  const knee = [vec([0.19, -0.06, -0.96]), vec([0.72, -0.04, -0.75])]
  const foot = new Matrix4()
  for (const [i, l] of legs.entries()) {
    const bind = frame(l.tip, vec([0, 1, 0]), vec([0, 0, 1])).invert()
    foot.copy(frame(ankle[i], instep[i], toe[i])).multiply(bind)
    fitLimb(b, l, b[1], foot, knee[i], 0.85)
  }

  const faceDirection = new Matrix4()
  const target = new Vector3()
  const look = new Vector3()
  const blink = (t, at) => pulse(t, at, at + 0.072, at + 0.113, at + 0.246)
  function fit(_actor, t, eye) {
    const time = MathUtils.euclideanModulo(t, period)
    const inhale = pulse(time, 3.45, 5.05, 5.54, exhaleAt)
    const exhale = pulse(time, exhaleAt, 6.02, 6.12, 6.85)
    const air = 0.24 * Math.sin((3 * TAU * time) / period) + 0.5 * inhale - 0.31 * exhale
    const visit = pulse(time, 8.25, 9.2, 10.5, 12.15)
    pivot(b[2], b[1], pelvis, 0.027 + 0.011 * air, 0, 0.007 * air)
    b[31].elements[7] = air
    pivot(b[3], b[2], nape, -0.375 - 0.024 * air, -face.angles[1] - 0.06, 0.045, 0, 0, 0.034)
    faceDirection.copy(b[3]).multiply(face.frame).premultiply(o.matrixWorld).invert()
    look.set(0, 0, 0)
    if (eye && visit) {
      target.copy(eye).applyMatrix4(faceDirection)
      if (target.z > 0 && eye.distanceToSquared(o.position) < 36) {
        look.set(
          clamp(1.7 * Math.atan2(target.x, target.z), -0.81, 0.81),
          clamp(1.55 * Math.atan2(target.y, target.z), -0.62, 0.62),
          0
        )
      }
    }
    expression(
      b,
      face,
      Math.max(blink(time, 1.44), blink(time, 6.31), blink(time, 8.72), blink(time, 13.18)),
      -0.13 + visit * look.x,
      0.06 + visit * look.y,
      0.035 + 0.14 * inhale + 0.09 * visit,
      -0.05 + 0.075 * visit,
      0.047 + 0.43 * exhale,
      0.064 + 0.075 * inhale
    )
    for (const [i, l] of arms.entries()) {
      fitLimb(b, l, b[2], hand[i], farElbowPole, 1, i === 0 ? cheekElbow : null)
      b[body.arms[i].finger].copy(hand[i])
    }
  }
  o.updateWorldMatrix(true, false)
  fit(a, 0)
  fairShoulders(o, 4, null, 'hip')
  a.update = () => {}
  supportedPose(w, a, fit)
  return o
}
