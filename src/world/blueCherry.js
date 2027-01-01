import { nativePalm } from './nativeHand.js'
import { principal } from './cast.js'
import { BufferAttribute, Group, Matrix4, Sphere, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp, color } from '../paint.js'
import { expression } from './acting.js'
import { Model } from './art.js'
import { digit } from './extremities.js'
import { person } from './people.js'
import { portrait } from './portrait.js'
import { assign, blink, pivot, pulse } from './rig.js'
import { sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const period = 10.8
const skin = 0xf0dcc1
const scale = 1.81
const front = new Vector3(0, 0, 1)
const identity = new Matrix4()
const vector = (point) => new Vector3(...point)
const grip = new Vector3(-0.018, 0.149, 0.047)
const radius = 0.0285

function frame(point, along, across) {
  const y = along.clone().normalize()
  const z = new Vector3().crossVectors(across, y).normalize()
  return new Matrix4().makeBasis(new Vector3().crossVectors(y, z), y, z).setPosition(point)
}

function normal(start, middle, end) {
  return middle.clone().sub(start).cross(end.clone().sub(middle)).normalize()
}

function limb(start, middle, end, bone) {
  const a = vector(start),
    b = vector(middle),
    c = vector(end)
  const n = normal(a, b, c)
  const from = frame(a, b.clone().sub(a), n).invert()
  const fromLower = frame(b, c.clone().sub(b), n).invert()
  const upper = a.distanceTo(b),
    lower = b.distanceTo(c)
  return {
    start: a,
    end: c,
    upper,
    lower,
    place(bones, shoulder, joint, wrist) {
      const side = normal(shoulder, joint, wrist)
      bones[bone].copy(frame(shoulder, joint.clone().sub(shoulder), side)).multiply(from)
      bones[bone + 1].copy(frame(joint, wrist.clone().sub(joint), side)).multiply(fromLower)
    },
    bend(start, end, pole) {
      const between = end.clone().sub(start)
      const distance = between.length()
      const axis = between.divideScalar(distance)
      const along = (upper * upper - lower * lower + distance * distance) / (2 * distance)
      const across = Math.sqrt(Math.max(0, upper * upper - along * along))
      const around = pole.clone().sub(start).addScaledVector(axis, -pole.clone().sub(start).dot(axis))
      return start.clone().addScaledVector(axis, along).addScaledVector(around.normalize(), across)
    },
  }
}

function retainBody(g) {
  const { joints, position } = g.attributes
  // The joined skin is the first part of the source mesh. Keep its collar
  // and wrist rings even where they share a joint with the replaced parts.
  const parent = Uint32Array.from({ length: position.count }, (_, i) => i)
  const root = (i) => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]]
      i = parent[i]
    }
    return i
  }
  for (let i = 0; i < g.index.count; i += 3) {
    const a = root(g.index.getX(i))
    parent[root(g.index.getX(i + 1))] = a
    parent[root(g.index.getX(i + 2))] = a
  }
  const joined = root(g.index.getX(0))
  const keep = (i) => root(i) === joined || (joints.getX(i) >= 13 && joints.getX(i) !== 15)
  const remap = new Map()
  const indices = []
  for (let i = 0; i < g.index.count; i += 3) {
    const triangle = [g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2)]
    if (!triangle.some(keep)) continue
    for (const p of triangle) {
      if (!remap.has(p)) remap.set(p, remap.size)
      indices.push(remap.get(p))
    }
  }
  const body = g.clone()
  body.setIndex(indices)
  for (const [name, input] of Object.entries(g.attributes)) {
    const output = new input.array.constructor(remap.size * input.itemSize)
    for (const [i, j] of remap)
      for (let k = 0; k < input.itemSize; k++)
        output[j * input.itemSize + k] = input.array[i * input.itemSize + k]
    body.setAttribute(name, new BufferAttribute(output, input.itemSize, input.normalized))
  }
  return body
}

function grasp(m, wrist, id) {
  const first = m.shapes.length
  const { cpu } = m.world
  const palm = [
    [0, -0.022, 0, 0.017, 0.016],
    [0, 0, 0, 0.024, 0.019],
    [0.002, 0.023, 0.003, 0.03, 0.022],
    [0.003, 0.042, 0.005, 0.036, 0.022],
    [0.002, 0.06, 0.006, 0.037, 0.02],
    [0, 0.077, 0.008, 0.035, 0.016],
    [-0.001, 0.087, 0.008, 0.023, 0.012],
  ]
  sweep(
    m,
    palm,
    (x, y, z) => color(skin).lerp(color(0xba775f), clamp(0.066 + 3 * z)),
    cpu ? 12 : 18,
    [0, 0, -1]
  )
  nativePalm(m.shapes[first], m.form, cpu ? 12 : 18, -1)
  const paths = [
    [
      [-0.028, 0.069, 0.008],
      [-0.037, 0.117, 0.008],
      [-0.039, 0.143, 0.018],
      [-0.036, 0.155, 0.036],
    ],
    [
      [-0.01, 0.08, 0.008],
      [-0.011, 0.119, 0.01],
      [-0.008, 0.137, 0.018],
      [-0.007, 0.134, 0.03],
    ],
    [
      [0.009, 0.08, 0.007],
      [0.014, 0.113, 0.012],
      [0.017, 0.124, 0.023],
      [0.014, 0.116, 0.04],
    ],
    [
      [0.026, 0.071, 0.005],
      [0.034, 0.098, 0.01],
      [0.035, 0.105, 0.02],
      [0.029, 0.097, 0.033],
    ],
    [
      [-0.021, 0.023, 0.009],
      [-0.046, 0.058, 0.023],
      [-0.047, 0.104, 0.052],
      [-0.039, 0.132, 0.056],
    ],
  ]
  for (let i = 0; i < paths.length; i++) {
    const [a, b, c, d] = paths[i].map(vector)
    const at = (t) => {
      const s = 1 - t
      return a
        .clone()
        .multiplyScalar(s ** 3)
        .addScaledVector(b, 3 * s * s * t)
        .addScaledVector(c, 3 * s * t * t)
        .addScaledVector(d, t ** 3)
        .toArray()
    }
    digit(
      m,
      at,
      [0.0113, 0.0107, 0.0101, 0.0092, 0.0147][i],
      skin,
      i === 4 ? [-1, 0, 0] : [0, 0, -1],
      0.86,
      1,
      (i + 1) % 5
    )
  }
  for (const g of m.shapes.slice(first)) g.translate(...wrist.toArray())
  assign(m, first, id)
}

function cherry(w, parent, wrist, bone) {
  const m = new Model(w, 883, 811, 'Вишня между пальцами')
  const p = wrist.clone().add(grip)
  const skin = m.oval(
    p.toArray(),
    [radius * 1.02, radius, radius * 0.98],
    (x, y, z) => {
      const glow = Math.exp(
        -(
          ((x - p.x + 0.016) / 0.014) ** 2 +
          ((y - p.y - 0.014) / 0.012) ** 2 +
          ((z - p.z + 0.017) / 0.019) ** 2
        )
      )
      return color(0xb33324)
        .lerp(color(0x742219), clamp(0.26 + 17 * (p.y - y)))
        .lerp(color(0xe28555), 0.77 * glow)
    },
    [],
    w.cpu ? 24 : 30
  )
  const { position } = skin.attributes
  for (let i = 0; i < position.count; i++) {
    const top = Math.max(0, (position.getY(i) - p.y) / radius)
    position.setY(i, position.getY(i) - 0.006 * top ** 9)
  }
  skin.computeVertexNormals()
  m.curl(
    [
      p
        .clone()
        .add(new Vector3(0, 0.021, 0))
        .toArray(),
      p
        .clone()
        .add(new Vector3(0.001, 0.032, -0.012))
        .toArray(),
      p
        .clone()
        .add(new Vector3(0.008, 0.039, -0.024))
        .toArray(),
      p
        .clone()
        .add(new Vector3(0.011, 0.043, -0.035))
        .toArray(),
    ],
    [0.0019, 0.0017, 0.0015, 0.0006],
    0x796541,
    12,
    6
  )
  const fruit = m.place()
  parent.add(fruit)
  fruit.matrixAutoUpdate = false
  const follow = () => {
    fruit.matrix.copy(parent.actor.b[bone])
    fruit.matrixWorldNeedsUpdate = true
  }
  ;(w.afterHands ??= []).push(follow)
  follow()
}

export function blueCherry(w, o) {
  const a = o.actor
  const draft = {
    ...w,
    scene: new Group(),
    cast: [],
    forms: [],
    poses: new Map(),
    blocks: [],
    block() {},
  }
  const source = person(draft, 851, 890, 1, 0, 'kneel', 2, 0, 0, 0, false)
  const body = { ...source.actor.body }
  const { arms, legs, pelvis } = body
  const m = new Model(w, 883, 811, 'Человек, подающий вишню')
  m.form = principal()
  portrait(m, body.face.origin, 2, [0, 0, 0], {
    size: 0.133,
    skin,
    length: 0.71,
    wig: 0x9a7b54,
  })
  const face = m.faces[0]
  body.face = face
  const near = arms[0],
    far = arms[1]
  const offer = limb(near.shoulder, near.elbow, near.wrist, near.id)
  const brace = limb(far.shoulder, far.elbow, far.wrist, far.id)
  grasp(m, offer.end, near.id + 2)
  near.knuckle = offer.end
    .clone()
    .add(new Vector3(0, 0.077, 0.008))
    .toArray()
  for (const g of m.shapes)
    if (!g.hasAttribute('art'))
      g.setAttribute('art', new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3))
  for (const [key, cached] of w.poses) if (cached === o) w.poses.set(key, o.clone(false))
  o.geometry = mergeGeometries([retainBody(source.geometry), m.mesh(w.flesh).geometry])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  o.boundingSphere = new Sphere(new Vector3(0, 0.72, 0), 1.07)
  o.name = m.name
  a.body = body
  a.carrier = true
  if (a.collider === w.blocks?.length - 1) {
    w.blocks.pop()
    delete a.collider
  }

  // The rear of the rind and the legs are hidden by the crown in the painting.
  const hip = new Vector3(0, pelvis, 0)
  o.scale.setScalar(scale)
  o.rotation.set(0.24, 0.58, -0.15, 'YXZ')
  o.position
    .set(-3.94, w.cpu ? 6.8115 : 6.8165, 32.91)
    .sub(hip.clone().multiplyScalar(scale).applyQuaternion(o.quaternion))
  o.updateWorldMatrix(true, false)
  const inverse = new Matrix4().copy(o.matrixWorld).invert()
  const at = (x, y, z) => new Vector3(x, y, z).applyMatrix4(inverse)
  const direction = (x, y, z) => new Vector3(x, y, z).transformDirection(inverse)
  const { b } = a
  const knees = [at(-4.48, 6.98, 33.58), at(-3.5, 7.45, 33.52)]
  const ankles = [at(-4.59, 6.321, 32.79), at(-3.38, 6.51, 32.58)]
  const footAcross = direction(1, 0.39, 0)
  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i],
      id = leg.thigh
    const chain = limb(leg.hip, leg.knee, leg.ankle, id)
    const end = ankles[i]
    chain.place(b, chain.start, chain.bend(chain.start, end, knees[i]), end)
    const slope = i === 0 ? direction(-0.12, -0.64, -0.75) : direction(0.09, -0.64, -0.76)
    b[id + 2]
      .copy(frame(end, slope, footAcross))
      .multiply(frame(chain.end, front.clone().negate(), new Vector3(1, 0, 0)).invert())
  }
  const elbow = at(-3.568, w.cpu ? 6.977 : 6.982, 33.66)
  const palm = at(-3.25, w.cpu ? 7.048 : 7.052, 33.36)
  const supportAxis = direction(0.1, -0.035, 0.95)
  const braceAhead = brace.end.clone().sub(vector(far.elbow)).normalize()
  const braceIn = new Vector3(-far.d, 0, 0.18)
  braceIn
    .addScaledVector(braceAhead, -braceIn.dot(braceAhead))
    .normalize()
    .applyAxisAngle(braceAhead, -0.07)
  const braceRest = frame(brace.end, braceAhead, braceIn).invert()
  const towardOffer = at(-3.038, 7.435, 33.86)
  const offerLook = direction(-0.13, -0.21, 1)
  const offerFrame = frame(offer.end, grip, offerLook).invert()
  const neck = [face.origin[0], face.origin[1] - 0.117, face.origin[2] - 0.04]
  const aim = new Vector3()
  const fruit = new Vector3()
  const rest = new Matrix4()
  const worldFruit = new Vector3()
  const reach = (t) => pulse(t % period, 2.65, 4.0, 6.15, 8.38)
  a.study = (t) => {
    const withdraw = reach(t)
    const attends = pulse(t % period, 0, 0.86, 9.66, period)
    return {
      fix: attends * (0.98 - 0.12 * withdraw),
      breath: attends * (0.12 + 0.24 * withdraw),
      brow: attends * (0.1 + 0.2 * withdraw),
      part: attends * (0.06 + 0.09 * withdraw),
    }
  }
  a.focusTarget = () => worldFruit.copy(fruit).applyMatrix4(o.matrixWorld)

  function pose(actor, t) {
    const cue = actor.study(t)
    const withdraw = reach(t)
    const breath = Math.sin((4 * Math.PI * t) / period)
    pivot(
      b[2],
      identity,
      hip.toArray(),
      0.02 + (0.012 + 0.005 * cue.breath) * breath,
      0.42 - 0.008 * withdraw,
      0.02 - 0.01 * withdraw
    )
    // Preserve the long bone length as the shoulder shifts above the fixed elbow.
    const shoulder = offer.start.clone().applyMatrix4(b[2])
    const shoulderFit = shoulder.clone().sub(elbow).setLength(offer.upper).add(elbow)
    b[2].setPosition(new Vector3().setFromMatrixPosition(b[2]).add(shoulderFit.clone().sub(shoulder)))
    const target = towardOffer.clone().addScaledVector(direction(-0.6, -0.41, 0.3), 0.078 * withdraw)
    const angle = target.sub(elbow).normalize()
    const wrist = elbow.clone().addScaledVector(angle, offer.lower)
    const twist = offerLook.clone().applyAxisAngle(angle, -0.1 * withdraw)
    b[near.id + 2].copy(frame(wrist, angle, twist)).multiply(offerFrame)
    b[near.finger].copy(b[near.id + 2])
    offer.place(b, shoulderFit, elbow, wrist)
    fruit
      .copy(offer.end)
      .add(grip)
      .applyMatrix4(b[near.id + 2])

    const farStart = brace.start.clone().applyMatrix4(b[2])
    brace.place(b, farStart, brace.bend(farStart, palm, at(-2.64, 8.0, 33.251)), palm)
    b[far.id + 2].copy(frame(palm, supportAxis, direction(0.04, -1, -0.03))).multiply(braceRest)
    b[far.finger].copy(b[far.id + 2])

    const turn = actor.noticedAt == null ? 0 : pulse(t - actor.noticedAt, 0.08, 0.47, 1.17, 1.88)
    aim
      .copy(fruit)
      .applyMatrix4(rest.copy(b[2]).invert())
      .sub(new Vector3(...face.origin))
    const yaw = Math.atan2(aim.x, aim.z)
    const nod = -Math.atan2(aim.y, Math.hypot(aim.x, aim.z))
    pivot(b[3], b[2], neck, 0.29 * nod + 0.052 - 0.08 * turn, 0.69 * yaw - 0.12 * turn, -0.11)
    aim.copy(fruit).applyMatrix4(rest.copy(b[3]).multiply(face.frame).invert())
    actor.fixation = cue.fix * (1 - turn) * clamp(aim.z / aim.length())
    expression(
      b,
      face,
      blink(t, actor.id),
      clamp((1.9 * aim.x) / Math.abs(aim.z), -1, 1) * (1 - turn),
      clamp((1.55 * aim.y) / Math.abs(aim.z), -1, 1) * (1 - turn),
      cue.brow,
      0.036 * withdraw,
      cue.part
    )
  }

  a.update = pose
  supportedPose(w, a, () => {})
  pose(a, 0)
  cherry(w, o, offer.end, near.id + 2)
  return { fruit: a.focusTarget, period, radius: radius * scale }
}
