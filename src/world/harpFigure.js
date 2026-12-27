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

function sculptBack(g, body, restNormals) {
  const { position: p, color: c, joints: j, normal: n } = g.attributes
  const { pelvis, theta, yaw, dip } = body
  const cos = Math.cos(theta),
    sin = Math.sin(theta)
  for (let i = 0; i < p.count; i++) {
    if (j.getX(i) > 2 || j.getY(i) > 3) continue
    const y = p.getY(i) - pelvis,
      z = p.getZ(i)
    const height = y * cos + z * sin
    const section = MathUtils.clamp(height / 0.528, 0, 1)
    const x = (p.getX(i) - 0.007 * Math.sin(6.1 * section)) / Math.cos(yaw * section)
    const h = height - x * dip * section
    const back = z * cos - y * sin + x * Math.sin(yaw * section) + 0.022 * Math.sin(5.31 * section)
    const side = Math.abs(x)
    const fade = smooth(-back, 0.023, 0.081) * smooth(h, 0.111, 0.24) * (1 - smooth(h, 0.48, 0.553))
    if (fade === 0) continue

    // The shoulder blade under the higher hand stretches up beside the
    // spine. Recess the furrow and the turn under each blade towards the chest.
    const tip = x < 0 ? 0.447 : 0.401
    const ridge = side - 0.084 - 0.3 * (h - tip)
    const blade = bell(ridge / 0.053) * bell((h - tip) / 0.108)
    const fold = bell((ridge - 0.037) / 0.028) * bell((h - tip + 0.071) / 0.074)
    const spine = bell(x / 0.025) * bell((h - 0.326) / 0.139)
    const recess = fade * (0.012 * fold + 0.008 * spine)
    p.setY(i, p.getY(i) - recess * sin)
    p.setZ(i, z + recess * cos)
    const light = fade * 0.13 * blade
    const shade = fade * (0.18 * fold + 0.112 * spine)
    c.setXYZ(
      i,
      c.getX(i) * (1 + light - shade),
      c.getY(i) * (1 + 0.77 * light - shade),
      c.getZ(i) * (1 + 0.53 * light - 0.88 * shade)
    )
  }
  g.computeVertexNormals()
  // Other surfaces carry their original modelling normals, including the
  // separate face and finger geometry merged into this mesh.
  for (let i = 0; i < n.count; i++) {
    if (j.getX(i) <= 3 && j.getY(i) <= 3) continue
    n.setXYZ(i, restNormals.getX(i), restNormals.getY(i), restNormals.getZ(i))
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
  sculptBack(g, body, source.attributes.normal)
  const { position: p, color: c, joints: j } = g.attributes
  for (const { id, wrist, elbow } of body.arms) {
    for (let k = 0; k < j.count; k++) {
      const x = j.getX(k),
        y = j.getY(k)
      if (x < id || x > id + 2 || y < id) continue
      const h = p.getY(k)
      if (x !== y && Math.max(x, y) <= id + 2) {
        const bend = MathUtils.smoothstep(h - elbow[1], -0.069, 0.062)
        const turn = MathUtils.smoothstep(h - wrist[1], -0.094, 0.012)
        if (turn > 0) j.setXYZ(k, id + 1, id + 2, Math.round(255 * turn))
        else j.setXYZ(k, id, id + 1, Math.round(255 * bend))
      }
      const pink = Math.exp(-(((h - wrist[1] - 0.073) / 0.046) ** 2))
      c.setXYZ(k, c.getX(k), c.getY(k) * (1 - 0.21 * pink), c.getZ(k) * (1 - 0.26 * pink))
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
  }
}

export function harpFigure(w) {
  const o = person(w, 1465, 733, 2.33, yaw, 'lift', 1, base(1459, 729) + 3.41)
  o.scale.setScalar(2.33)
  o.position.x = X(1459) + 1.1 * (origin.x * Math.cos(yaw) + origin.z * Math.sin(yaw))
  o.position.z = Z(729) + 1.1 * (origin.z * Math.cos(yaw) - origin.x * Math.sin(yaw))
  const { b, body, id } = o.actor
  const { arms, legs, face, pelvis } = body
  o.name = 'На золотых струнах'
  o.actor.body = {
    ...body,
    face: {
      ...face,
      voice: ['groan', 10, 0.119, 11.9, 0.876, 'sigh'],
      breathAt: 1.03,
      breathPeriod: 11.9,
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
  b[30].elements.splice(0, 8, -0.28, -0.41, -0.56, 0.39, 0.31, 0.57, -0.33, -0.7)
  b[30].elements.splice(12, 4, -0.84, 0.24, -0.42, 0.49)
  b[31].elements.splice(0, 7, 0.45, -0.43, -0.59, 0.21, -0.51, -0.66, -0.16)

  o.actor.update = (a, t) => {
    const phase = 1.51 * t + 0.32 * Math.sin(t * 0.71)
    const air = Math.sin(phase) + 0.16 * Math.sin(2 * phase - 0.62)
    const effortAt = (t + 2.8) % 11.9
    const strain = pulse(effortAt, 3.1, 3.74, 4.42, 6.32)
    const brace = pulse(effortAt, 3.39, 4.05, 4.67, 6.49)
    const vibration = smooth(harp?.vibration ?? 0, 0.05, 0.68)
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
      0.014 * air,
      -0.115 + 0.027 * strain,
      -0.247 + 0.018 * sway + 0.018 * (strain - brace),
      0,
      lift * 0.47
    )
    pivot(
      b[3],
      b[2],
      neck,
      1.01 - 0.18 * chin + 0.036 * air * (1 - 0.45 * chin),
      0.12 + 0.11 * glance,
      -0.11 + 0.045 * sway
    )
    expression(
      b,
      face,
      Math.max(blink(t, id), 0.21 + 0.44 * strain),
      0.35 * glance,
      -0.54 + 0.14 * chin - 0.075 * vibration,
      -0.41 - 0.31 * strain,
      -0.61,
      0.19 + 0.12 * air + 0.39 * chin,
      0.09 * brace + 0.09 * vibration
    )
    high(brace + 0.12 * vibration * (1 - brace), Math.sin(12.6 * t))
    low(strain + 0.23 * vibration * (1 - strain), Math.sin(10.3 * t + 0.82))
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
