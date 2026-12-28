import { BufferAttribute, Group, Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, clamp } from '../paint.js'
import { Model } from './art.js'
import { expression } from './acting.js'
import { hand } from './extremities.js'
import { person } from './people.js'
import { portrait } from './portrait.js'
import { assign, bind, blink, pivot, pulse } from './rig.js'
import { placeParts, rings, surfaceSampler } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xecd5b7
const rootYaw = 1.42
const lipTarget = new Vector3(-3.355, 5.328, 36.318)
const raisedFace = -1.27
const duckPeriod = (6 * Math.PI) / 0.93
const vector = (p) => new Vector3(...p)
const identity = new Matrix4()

function segment(start, end, normal) {
  const along = end.clone().sub(start).normalize()
  return new Matrix4()
    .makeBasis(along, new Vector3().crossVectors(normal, along), normal)
    .setPosition(start)
}
function legJoint(start, middle, end) {
  return middle.clone().sub(start).cross(end.clone().sub(middle)).normalize()
}
function fold(points, slot) {
  const [start, middle, end] = points.map(vector)
  const normal = legJoint(start, middle, end)
  const top = segment(start, middle, normal).invert()
  const bottom = segment(middle, end, normal).invert()
  const first = start.distanceTo(middle)
  const second = middle.distanceTo(end)
  return {
    place(b, a, b1, c) {
      const n = legJoint(a, b1, c)
      b[slot].copy(segment(a, b1, n)).multiply(top)
      b[slot + 1].copy(segment(b1, c, n)).multiply(bottom)
    },
    open(start, target, pole) {
      const axis = target.clone().sub(start)
      const distance = axis.length()
      axis.divideScalar(distance)
      const along = (first * first - second * second + distance * distance) / (2 * distance)
      return start
        .clone()
        .addScaledVector(axis, along)
        .addScaledVector(
          pole.clone().addScaledVector(axis, -pole.dot(axis)).normalize(),
          Math.sqrt(Math.max(0, first * first - along * along))
        )
    },
    first,
    second,
  }
}

function trimmed(source) {
  const { joints } = source.attributes
  const keep = (i) => {
    const j = joints.getX(i)
    return j < 3 || (j > 12 && ![15, 18, 25, 26].includes(j))
  }
  const g = source.clone()
  const index = []
  const map = new Map()
  for (let i = 0; i < source.index.count; i += 3) {
    const face = [source.index.getX(i), source.index.getX(i + 1), source.index.getX(i + 2)]
    if (!face.some(keep)) continue
    for (const old of face) {
      if (!map.has(old)) map.set(old, map.size)
      index.push(map.get(old))
    }
  }
  g.setIndex(index)
  for (const [name, attr] of Object.entries(source.attributes)) {
    const array = new attr.array.constructor(map.size * attr.itemSize)
    for (const [old, next] of map)
      for (let k = 0; k < attr.itemSize; k++)
        array[next * attr.itemSize + k] = attr.array[old * attr.itemSize + k]
    g.setAttribute(name, new BufferAttribute(array, attr.itemSize, attr.normalized))
  }
  return g
}

function openMouth(m, skull, face) {
  const h = face.h
  const scaling = new Matrix4().makeScale(0.975 * h, h, h)
  const toHead = face.frame.clone().multiply(scaling)
  const centre = -0.57
  const width = 0.222
  const height = 0.157
  const fromHead = toHead.clone().invert()
  const muzzle = surfaceSampler(skull.clone().applyMatrix4(fromHead), -0.81, -0.38)
  const depthAt = (x, y) => muzzle(x, y, 0.66)
  const jaw = (x, y, z) => {
    const under = clamp((-y - 0.51) / 0.22)
    const front = clamp((z - 0.22) / 0.3)
    return [x, y + 0.12 * under * front, z - 0.063 * under * front]
  }
  for (const g of m.shapes) {
    const { position, color: tint } = g.attributes
    const p = new Vector3()
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(fromHead)
      const { x, y, z } = p
      if (z < 0.3 || Math.abs(x) > 0.33 || y > 0.04 || y < -0.81) continue
      const tip = Math.exp(-((x / 0.098) ** 2 + ((y + 0.271) / 0.151) ** 2))
      const r = Math.hypot(x / width, (y - centre) / height)
      const pocket = g === skull ? clamp((1.065 - r) * 4) : 0
      const pigment = 1 - 0.91 * pocket
      p.set(...jaw(x, y, z))
        .add(new Vector3(0, 0.087 * tip, -0.21 * pocket - 0.147 * tip))
        .applyMatrix4(toHead)
      position.setXYZ(i, p.x, p.y, p.z)
      tint.setXYZ(
        i,
        tint.getX(i) * pigment,
        tint.getY(i) * pigment * (1 - 0.53 * pocket),
        tint.getZ(i) * pigment
      )
    }
    g.computeVertexNormals()
  }
  const start = m.shapes.length
  // Carry the vermilion around the aperture. The deepest surface is recessed
  // behind the lip and the tooth edge so the open profile has its own depth.
  const path = (angle, r) => {
    const x = width * r * Math.sin(angle)
    const y = centre + height * r * Math.cos(angle) + 0.016 * x
    return [x, y, depthAt(x, y)]
  }
  rings(
    m,
    9,
    m.world.cpu ? 28 : 48,
    (j, a) => {
      const r = j / 8
      const [x, y, z] = path(a, r)
      return jaw(x, y, z - 0.085 + 0.087 * r ** 5)
    },
    (x, y) => color(0x46231d).lerp(color(0x8a473d), clamp(4 * (centre - y)))
  )
  const lips = rings(
    m,
    8,
    m.world.cpu ? 28 : 48,
    (j, a) => {
      const v = j / 7
      const [x, y, z] = path(a, 0.91 + 0.27 * v)
      const bow = Math.sin(v * Math.PI)
      return jaw(x, y, z + 0.051 * bow + 0.006 * (1 - v))
    },
    (x, y, z, i) => {
      const v = Math.floor(i / (m.world.cpu ? 28 : 48)) / 7
      return color(y > centre ? 0x9e654e : 0xb47961).lerp(color(skin), v * v)
    }
  )
  bind(lips, 3, 11, (x, y) => clamp((centre - y) * 6))
  m.oval([0, -0.458, depthAt(0, -0.458) - 0.018], [0.117, 0.023, 0.017], 0xe7dbbe, [], 12)
  assign(m, start, 3)
  placeParts(m, start, face.origin, face.angles, [0.975 * h, h, h])
  return new Vector3(...path(0, 1)).add(new Vector3(0, 0, 0.046)).applyMatrix4(toHead)
}

function cherries(w, o, arm, rest, grip) {
  const m = new Model(w, 841, 886, 'Две вишни в ладони')
  const stalks = new Model(w, 841, 886, 'Стебли двух вишен')
  const pinch = grip.clone().applyMatrix4(rest)
  const intoHand = new Vector3(-0.012, 0.03, -0.039)
  const crown = new Vector3(0, 0.072, 0)
  for (const [dx, dy, dz, r] of [
    [0.155, 0.218, -0.025, 0.077],
    [0.26, 0.025, 0.015, 0.074],
  ]) {
    const p = pinch.clone().add(new Vector3(0.025, dy, dx))
    p.x += dz
    const top = p.clone().add(crown)
    const bow = pinch
      .clone()
      .lerp(top, 0.53)
      .add(new Vector3(0.007, 0.025, 0.022))
    stalks.curl(
      [top.toArray(), bow.toArray(), pinch.toArray(), pinch.clone().add(intoHand).toArray()],
      [0.0063, 0.0055, 0.0058, 0.0033],
      (x, y, z) => color(0xad9548).lerp(color(0x5a6c30), clamp(3 * (z - pinch.z) + 0.3)),
      15,
      8
    )
    const g = m.oval(
      p.toArray(),
      [r, r * 0.97, r * 1.04],
      (x, y, z) => {
        const lit = Math.exp(-(((x - p.x + 0.065) / 0.038) ** 2 + ((y - p.y - 0.044) / 0.052) ** 2))
        return color(0xb94828)
          .lerp(color(0x792a1d), clamp(4 * (p.y - y) + 0.34))
          .lerp(color(0xf17e44), 0.73 * lit)
      },
      [],
      w.cpu ? 15 : 23
    )
    const pt = g.attributes.position
    for (let j = 0; j < pt.count; j++) {
      const rise = (pt.getY(j) - p.y) / r
      pt.setY(j, pt.getY(j) - 0.016 * clamp((rise - 0.61) / 0.39) ** 2)
    }
    g.computeVertexNormals()
  }
  const tip = pinch.clone().add(intoHand)
  stalks.curl(
    [
      tip.toArray(),
      tip
        .clone()
        .add(new Vector3(-0.022, -0.07, -0.052))
        .toArray(),
      tip
        .clone()
        .add(new Vector3(-0.039, -0.153, -0.13))
        .toArray(),
      tip
        .clone()
        .add(new Vector3(-0.04, -0.257, -0.147))
        .toArray(),
      tip
        .clone()
        .add(new Vector3(-0.023, -0.288, -0.124))
        .toArray(),
    ],
    [0.006, 0.0063, 0.0062, 0.005, 0.0008],
    0x7c783a,
    20,
    7
  )
  stalks.curl(
    [
      tip
        .clone()
        .add(new Vector3(-0.017, -0.084, -0.07))
        .toArray(),
      tip
        .clone()
        .add(new Vector3(-0.026, -0.103, 0.027))
        .toArray(),
      tip
        .clone()
        .add(new Vector3(-0.024, -0.186, 0.059))
        .toArray(),
      tip
        .clone()
        .add(new Vector3(-0.029, -0.277, 0.011))
        .toArray(),
      tip
        .clone()
        .add(new Vector3(-0.03, -0.279, -0.042))
        .toArray(),
    ],
    [0.0052, 0.0047, 0.0036, 0.0027, 0.0008],
    0x969654,
    22,
    7
  )
  const fruit = new Group()
  fruit.name = 'Хват двух вишен'
  for (const model of [m, stalks]) {
    const mesh = model.place()
    fruit.add(mesh)
    mesh.position.set(0, 0, 0)
  }
  o.add(fruit)
  fruit.matrixAutoUpdate = false
  const inverse = rest.clone().invert()
  const follow = () => {
    fruit.matrix.copy(o.actor.b[arm.id + 2]).multiply(inverse)
    fruit.matrixWorldNeedsUpdate = true
  }
  ;(w.afterHands ??= []).push(follow)
  return follow
}

export function blueTaster(w, o) {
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
  const source = person(draft, 841, 886, 1, 0, 'kneel', 0, 0, 0, 0, false)
  const body = { ...source.actor.body }
  const { arms, legs, pelvis } = body
  const m = new Model(w, 841, 886, 'Синий плод · человек с вишнями')
  const { origin, angles } = body.face
  portrait(m, origin, 0, angles, { size: 0.148, length: 1.015, skin, wig: 0x5d492d })
  const face = m.faces[0]
  const skull = m.shapes[0]
  m.shapes = m.shapes.filter((g) => g.attributes.joints.getY(0) !== face.slot + 7)
  const lips = openMouth(m, skull, face)
  body.face = face

  const armFolds = arms.map((arm) => fold([arm.shoulder, arm.elbow, arm.wrist], arm.id))
  const legFolds = legs.map((leg) => fold([leg.hip, leg.knee, leg.ankle], leg.thigh))
  const seated = new Matrix4()
  const neck = [origin[0], origin[1] - 0.122, origin[2] - 0.021]
  const dip = new Matrix4()
  pivot(dip, identity, neck, raisedFace - angles[0], 0.128 - angles[1], -0.01 - angles[2])
  const bodyOrigin = lips.clone().applyMatrix4(dip)
  o.scale.setScalar(1.81)
  o.rotation.set(0, rootYaw, 0)
  o.position
    .copy(lipTarget)
    .sub(bodyOrigin.multiplyScalar(o.scale.y).applyAxisAngle(new Vector3(0, 1, 0), rootYaw))
  o.name = m.name
  a.body = body
  a.carrier = true
  if (a.collider === w.blocks?.length - 1) {
    w.blocks.pop()
    delete a.collider
  }
  o.updateWorldMatrix(true, false)

  const hands = arms.map((arm) => {
    const near = arm.d < 0
    const { shoulder, id, wrist, d } = arm
    const at = near
      ? new Vector3(-0.233, pelvis + 0.039, 0.313)
      : new Vector3(0.266, pelvis - 0.035, -0.106)
    const axis = near ? new Vector3(0.015, -0.68, 0.74) : new Vector3(-0.48, -0.76, 0.28)
    axis.normalize()
    const original = new Vector3(...wrist)
    const fakeElbow = original.clone().addScaledVector(axis, -0.19)
    const start = m.shapes.length
    const roll = near ? -0.72 : -0.17
    hand(m, fakeElbow.toArray(), wrist, d, skin, near, near ? 0.09 : 0.59, roll)
    assign(m, start, id + 2)
    const palm = new Vector3(-d, 0, 0.18)
    palm
      .addScaledVector(axis, -palm.dot(axis))
      .normalize()
      .applyAxisAngle(axis, roll * d)
    const grip = original.clone().addScaledVector(axis, 0.116).addScaledVector(palm, 0.033)
    const rest = new Matrix4().makeTranslation(at.x - original.x, at.y - original.y, at.z - original.z)
    return { near, at, grip, rest, shoulder: vector(shoulder), id }
  })
  for (const g of m.shapes)
    if (!g.hasAttribute('art'))
      g.setAttribute('art', new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3))
  const extras = m.mesh(w.flesh).geometry
  const flesh = trimmed(source.geometry)
  o.geometry = mergeGeometries([flesh, extras])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  o.geometry.boundingSphere.radius += 0.28
  const { b } = a
  b[31].identity()

  for (let i = 0; i < legs.length; i++) {
    const { hip, ankle, d, thigh } = legs[i]
    const leg = legFolds[i]
    const h = vector(hip)
    const knee = h
      .clone()
      .add(new Vector3(0.12 + d * 0.126, -0.043 - 0.04 * d, 0.39).setLength(leg.first))
    const heel = knee
      .clone()
      .add(new Vector3(0.08 + d * 0.11, -0.23 + 0.028 * d, -0.34).setLength(leg.second))
    leg.place(b, h, knee, heel)
    pivot(
      b[thigh + 2],
      identity,
      ankle,
      0.58 - 0.19 * d,
      -0.18 - 0.25 * d,
      0.15 * d,
      heel.x - ankle[0],
      heel.y - ankle[1],
      heel.z - ankle[2]
    )
  }
  const support = hands[1]
  const grasp = hands[0]

  function pose(actor, t) {
    const study = actor.study?.(t)
    const dip = pulse(t % duckPeriod, 3.94, 5.02, 5.69, 7.83)
    const breath = Math.sin(t * 1.71 + 0.13 * Math.sin(t * 0.81))
    const recoil = -0.013 * dip
    pivot(b[2], seated, [0, pelvis + 0.23, 0], 0.009 * breath + 0.006 * (study?.breath ?? 0), 0, 0)
    pivot(
      b[3],
      b[2],
      neck,
      raisedFace - angles[0] + recoil,
      0.128 - angles[1],
      -0.01 - angles[2],
      0,
      -0.028 * dip,
      -0.013 * dip
    )
    for (let i = 0; i < hands.length; i++) {
      const { near, at, rest, shoulder, id } = hands[i]
      const raised = near ? 0.012 * Math.sin(t * 1.14) * dip : 0
      b[id + 2].copy(rest)
      b[id + 2].elements[13] += raised
      const start = shoulder.clone().applyMatrix4(b[2])
      const end = at.clone().add(new Vector3(0, raised, 0))
      const pole = near ? new Vector3(-1, -0.72, -0.45) : new Vector3(1, 0.12, 0.93)
      const elbow = armFolds[i].open(start, end, pole)
      armFolds[i].place(b, start, elbow, end)
      b[id === 13 ? 25 : 26].copy(b[id + 2])
    }
    const turn = actor.noticedAt == null ? 0 : clamp(1 - Math.abs(t - actor.noticedAt - 1.15) / 1.15)
    expression(
      b,
      face,
      blink(t, actor.id),
      -0.06 + 0.45 * turn,
      0.72 + 0.16 * dip,
      study?.brow ?? 0,
      0,
      study?.part ?? 0
    )
  }

  a.update = pose
  supportedPose(w, a, () => {})
  pose(a, 0)
  cherries(w, o, arms[0], grasp.rest, grasp.grip)()
  return {
    seat: new Vector3(0.012, pelvis - 0.108, -0.078).applyMatrix4(o.matrixWorld),
    hand: support.grip.clone().applyMatrix4(support.rest).applyMatrix4(o.matrixWorld),
    lip: (out = new Vector3()) => out.copy(lips).applyMatrix4(b[3]).applyMatrix4(o.matrixWorld),
  }
}
