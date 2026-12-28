import { harpScale } from './stature.js'
import { BufferGeometry, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { person } from './people.js'
import { base, X, Z } from './map.js'
import { blink, drift, pivot, pulse } from './rig.js'
import { expression } from './acting.js'

// Local coordinates of the gilded frame, including the moulding below the strings.
const yaw = 0.35
const origin = new Vector3(-0.48, 3.1, 0.44)
const scale = 2.33 / 1.1
const course = (i) => -1.127 + i * 0.154
const onHarp = (x, y, z) => new Vector3(x, y, z).sub(origin).divideScalar(scale)
const bell = (x) => Math.exp(-x * x)
const smooth = MathUtils.smoothstep
const breathPeriod = 11.9
const breathAt = 1.03

function sculptBack(g, body) {
  const { position: p, color: c, joints: j } = g.attributes
  const { pelvis, theta, yaw, dip } = body
  const cos = Math.cos(theta),
    sin = Math.sin(theta)
  for (let i = 0; i < p.count; i++) {
    const first = j.getX(i),
      second = j.getY(i)
    if (first > 2 || second > 3) continue
    const y = p.getY(i) - pelvis,
      z = p.getZ(i)
    const height = y * cos + z * sin
    const section = MathUtils.clamp(height / 0.528, 0, 1)
    const x = (p.getX(i) - 0.007 * Math.sin(6.1 * section)) / Math.cos(yaw * section)
    const h = height - x * dip * section
    const back = z * cos - y * sin + x * Math.sin(yaw * section) + 0.022 * Math.sin(5.31 * section)
    const side = Math.abs(x)
    const fade = smooth(-back, 0.018, 0.078) * smooth(h, 0.032, 0.137) * (1 - smooth(h, 0.64, 0.719))
    if (fade === 0) continue

    // Follow each blade from its lower angle towards the raised shoulder.
    // Let the ridges dissolve into the deltoid and into the long lumbar columns.
    const tip = x < 0 ? 0.407 : 0.38
    const edge = side - 0.068 - (x < 0 ? 0.45 : 0.62) * (h - tip)
    const blade = bell((edge - 0.018) / 0.051) * bell((h - tip - 0.029) / 0.095)
    const fold = bell((edge + 0.018) / 0.024) * bell((h - tip + 0.034) / 0.068)
    const seam = smooth(side, 0.117, 0.195) * smooth(h, 0.39, 0.48)
    const lumbar = bell((side - 0.041) / 0.034) * bell((h - 0.206) / 0.119)
    const spine = bell(x / 0.019) * bell((h - 0.314) / 0.168)
    const nape = bell((side - 0.036 - 0.7 * (0.605 - h)) / 0.022) * bell((h - 0.58) / 0.077)
    const depth =
      fade * ((0.012 * blade - 0.009 * fold) * (1 - seam) + 0.009 * lumbar - 0.005 * spine + 0.007 * nape)
    p.setY(i, p.getY(i) + depth * sin)
    p.setZ(i, z - depth * cos)

    const light = fade * (0.11 * blade * (1 - seam) + 0.085 * lumbar + 0.07 * nape)
    const shade = fade * (0.14 * fold * (1 - seam) + 0.105 * spine)
    c.setXYZ(
      i,
      c.getX(i) * (1 + light - 0.94 * shade),
      c.getY(i) * (1 + 0.79 * light - shade),
      c.getZ(i) * (1 + 0.56 * light - 0.87 * shade)
    )
  }
}

// The stock raised arms bend early at the elbow. Concentrate the flex
// at the joint for this extended pose, preserving the full forearm length.
function tighten(o, body) {
  const source = o.geometry
  const g = new BufferGeometry().setIndex(source.index)
  g.sitter = source.sitter
  for (const [key, attr] of Object.entries(source.attributes)) {
    const paintedSkin = key === 'position' || key === 'normal' || key === 'color'
    g.setAttribute(key, paintedSkin || key === 'joints' ? attr.clone() : attr)
  }
  o.geometry = g
  sculptBack(g, body)
  const { position: p, color: c, joints: j, normal: n } = g.attributes
  g.computeVertexNormals()
  // Retain the modelling normals of the separate parts of the face and hands.
  const restNormals = source.attributes.normal
  for (let i = 0; i < n.count; i++) {
    if (j.getX(i) <= 2 && j.getY(i) <= 3) continue
    n.setXYZ(i, restNormals.getX(i), restNormals.getY(i), restNormals.getZ(i))
  }
  for (const { d, id, shoulder, wrist, elbow } of body.arms) {
    for (let k = 0; k < j.count; k++) {
      const x = j.getX(k),
        y = j.getY(k)
      const onArm = x >= id && x <= id + 2 && y >= id
      if (!onArm && x !== id && y !== id) continue
      const h = p.getY(k)
      if (onArm && x !== y && y <= id + 2) {
        const bend = MathUtils.smoothstep(h - elbow[1], -0.069, 0.062)
        const turn = MathUtils.smoothstep(h - wrist[1], -0.094, 0.012)
        if (turn > 0) j.setXYZ(k, id + 1, id + 2, Math.round(255 * turn))
        else j.setXYZ(k, id, id + 1, Math.round(255 * bend))
      }
      const pink = bell((h - wrist[1] - 0.073) / 0.046)
      const rear = smooth(shoulder[2] + 0.028 - p.getZ(k), 0.013, 0.066)
      const cap =
        rear *
        bell((h - shoulder[1] - 0.067) / 0.092) *
        bell(((p.getX(k) - shoulder[0]) * d - 0.043) / 0.069)
      const crease =
        rear *
        bell((h - shoulder[1] - 0.005) / 0.032) *
        bell(((p.getX(k) - shoulder[0]) * d + 0.007) / 0.044)
      c.setXYZ(
        k,
        c.getX(k) * (1 + 0.13 * cap - 0.108 * crease),
        c.getY(k) * (1 + 0.106 * cap - 0.128 * crease - 0.21 * pink),
        c.getZ(k) * (1 + 0.068 * cap - 0.112 * crease - 0.26 * pink)
      )
    }
  }
}

function reach(b, arm, target, pole) {
  const { d, id, finger } = arm
  const shoulder = new Vector3(...arm.shoulder)
  const elbow = new Vector3(...arm.elbow)
  const wrist = new Vector3(...arm.wrist)
  const upper = elbow.clone().sub(shoulder)
  const lower = wrist.clone().sub(elbow)
  const a = upper.lengthSq(),
    c = lower.lengthSq()
  const root = new Vector3(),
    joint = new Vector3(),
    axis = new Vector3()
  const q = new Quaternion(),
    v = new Vector3()

  // Reconstruct the palm frame used by hand(). The backs of the two
  // hands face the observer, one stretched upwards, one across the courses.
  const dir = lower.clone().normalize()
  const inward = new Vector3(-d, 0, 0.18)
  inward
    .addScaledVector(dir, -inward.dot(dir))
    .normalize()
    .applyAxisAngle(dir, -0.07 * d)
  const palm = new Matrix4().makeBasis(v.crossVectors(dir, inward), dir, inward).invert()
  const along = d < 0 ? new Vector3(0.077, 1, 0) : new Vector3(1, 0.553, 0)
  along.normalize()
  const normal = new Vector3(0, 0, -1)
  const hinge = new Vector3().crossVectors(along, normal)
  palm.premultiply(new Matrix4().makeBasis(hinge, along, normal))
  palm.setPosition(v.copy(wrist).applyMatrix4(palm).negate().add(target))
  const knuckle = target.clone().addScaledVector(along, 0.082)

  function bone(out, from, vector, start, end) {
    q.setFromUnitVectors(vector, v.subVectors(end, start).normalize())
    out.makeRotationFromQuaternion(q)
    out.setPosition(v.copy(from).applyQuaternion(q).negate().add(start))
  }
  upper.normalize()
  lower.normalize()
  return (effort, tremor) => {
    // Intersect the upper and lower arm spheres at each breath. Both
    // wrists hold their stations even while the shoulders rotate.
    root.copy(shoulder).applyMatrix4(b[2])
    axis.subVectors(target, root)
    const distance = axis.length()
    axis.normalize()
    const run = (a - c + distance * distance) / (2 * distance)
    const depth = Math.sqrt(Math.max(0, a - run * run))
    joint.copy(pole).addScaledVector(axis, -axis.dot(pole)).normalize()
    joint.multiplyScalar(depth).add(root).addScaledVector(axis, run)
    bone(b[id], shoulder, upper, root, joint)
    bone(b[id + 1], elbow, lower, joint, target)
    b[id + 2].copy(palm)
    const curl = (d < 0 ? 0.29 : 0.69) + 0.14 * effort + 0.023 * tremor
    const fingers = b[finger].makeRotationAxis(hinge, curl)
    fingers.setPosition(v.copy(knuckle).applyMatrix4(fingers).negate().add(knuckle))
    fingers.multiply(palm)
    return curl
  }
}

export function harpFigure(w) {
  const o = person(w, 1465, 733, 2.33 * harpScale, yaw, 'lift', 1, base(1459, 729) + 3.41 * harpScale)
  // Seen from the book it is the back that faces the viewer. Reflect the
  // whole kinematic chain through the strings, keeping the high hand left.
  o.scale.set(2.33, 2.33, -2.33).multiplyScalar(harpScale)
  o.position.x = X(1459) + 1.1 * harpScale * (origin.x * Math.cos(yaw) - origin.z * Math.sin(yaw))
  o.position.z = Z(729) + 1.1 * harpScale * (-origin.z * Math.cos(yaw) - origin.x * Math.sin(yaw))
  const { b, body, id } = o.actor
  const { arms, legs, face, pelvis } = body
  o.name = 'На золотых струнах'
  o.actor.body = {
    ...body,
    face: {
      ...face,
      voice: ['groan', 10, 0.119, 11.9, 0.876, 'sigh'],
      breathAt,
      breathPeriod,
    },
  }
  tighten(o, body)
  const hips = [0, pelvis, 0]
  const neck = [face.origin[0], face.origin[1] - 0.089, face.origin[2] - 0.032]
  const high = reach(b, arms[0], onHarp(course(7) + 0.04, 7.273, 0.088), new Vector3(-0.95, 0, 0.21))
  const low = reach(b, arms[1], onHarp(course(20) - 0.192, 6.571, 0.086), new Vector3(0.11, -0.68, 0.88))
  const harp = w.resonators?.harp

  // A long, drawn-in waist, hollow cheeks and deep umber hair.
  // These shape and pigment parameters belong to this portrait only.
  b[27].elements.splice(0, 4, 0.43, -0.35, -0.27, -0.14)
  // Enable the anatomical tension in the shared skin and portrait shader.
  b[27].elements[11] = -2
  b[30].elements.splice(0, 8, -0.28, -0.41, -0.56, 0.39, 0.31, 0.57, -0.33, -0.7)
  b[30].elements.splice(12, 4, -0.84, 0.24, -0.42, 0.49)
  b[31].elements.splice(0, 7, 0.45, -0.43, -0.59, 0.21, -0.51, -0.66, -0.16)

  o.actor.update = (a, t) => {
    const phase = 1.51 * t + 0.32 * Math.sin(t * 0.71)
    const air = Math.sin(phase) + 0.16 * Math.sin(2 * phase - 0.62)
    const effortAt = MathUtils.euclideanModulo(t + 2.8, breathPeriod)
    const peak = breathAt + 2.8
    // The rib cage fills ahead of the sigh and empties as the chin comes up.
    const draw = pulse(effortAt, peak - 0.95, peak, peak + 0.13, peak + 1.28)
    const release = pulse(effortAt, peak + 0.11, peak + 0.49, peak + 0.82, peak + 1.77)
    const breath = (0.39 - 0.22 * draw) * air + 0.65 * draw - 0.32 * release
    const strain = pulse(effortAt, 3.1, 3.74, 4.42, 6.32)
    const brace = pulse(effortAt, 3.39, 4.05, 4.67, 6.49)
    const vibration = smooth(harp?.vibration ?? 0, 0.05, 0.68)
    const pull = 0.75 * brace + 0.25 * vibration
    b[31].elements[7] = breath
    b[27].elements[9] = 0.29 * strain - 0.59 * brace
    b[27].elements[10] = 0.2 + 0.58 * pull + 0.14 * strain
    // The chin lifts after the shoulders and hangs for a moment on the release.
    const chin = pulse(effortAt, 3.29, 4.01, 4.8, 6.62)
    const sway = Math.sin(1.03 * t + 0.46 * Math.cos(0.53 * t))
    const glance = drift(t, id, 16, 3.8)
    const lift = 0.005 * air + 0.013 * strain
    // Weight passes to the higher grip just after the lower hand tightens.
    pivot(b[1], b[0], hips, 0, 0.32, -0.21, 0.22 + 0.01 * sway - 0.008 * brace, lift, 0.008 * sway)
    pivot(
      b[2],
      b[1],
      hips,
      0.025 * breath,
      -0.115 + 0.027 * strain + 0.006 * vibration,
      -0.247 + 0.018 * sway + 0.018 * (strain - brace),
      0,
      lift * 0.47 + 0.004 * draw
    )
    pivot(
      b[3],
      b[2],
      neck,
      1.01 - 0.18 * chin + 0.038 * breath * (1 - 0.45 * chin),
      0.12 + 0.11 * glance,
      -0.11 + 0.045 * sway - 0.022 * brace
    )
    expression(
      b,
      face,
      Math.max(blink(t, id), 0.17 + 0.44 * strain),
      0.35 * glance + 0.11 * vibration,
      -0.54 + 0.14 * chin - 0.075 * vibration,
      -0.41 - 0.31 * strain + 0.12 * release,
      -0.61,
      0.17 + 0.105 * breath + 0.25 * chin + 0.21 * release,
      0.09 * brace + 0.15 * vibration,
      0.21 * strain + 0.17 * vibration
    )
    const upperCurl = high(
      brace + 0.12 * vibration * (1 - brace),
      (0.24 + 0.76 * pull) * Math.sin(12.6 * t)
    )
    const lowerCurl = low(
      strain + 0.23 * vibration * (1 - strain),
      (0.24 + 0.58 * strain + 0.18 * vibration) * Math.sin(10.3 * t + 0.82)
    )
    harp?.press?.(upperCurl, lowerCurl)
    // One calf trails the other. The toes hang below the heels, and
    // the small swing of the legs lags behind the pelvis.
    const trail = Math.sin(1.03 * t - 0.61)
    for (const { thigh, hip, knee, ankle, d } of legs) {
      const near = d < 0
      pivot(b[thigh], b[1], hip, near ? -0.27 : 0.118, -0.21, (near ? -0.033 : -0.105) + 0.029 * trail)
      pivot(b[thigh + 1], b[thigh], knee, (near ? 0.19 : 0.26) + 0.036 * trail)
      pivot(b[thigh + 2], b[thigh + 1], ankle, 0.85 + 0.041 * air, near ? -0.94 : -0.42, 0.14 * d)
    }
  }
  return o
}
