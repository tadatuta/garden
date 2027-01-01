import { casting } from './cast.js'
import { nativePalm } from './nativeHand.js'
import { BufferAttribute, BufferGeometry, Group, MathUtils, Matrix4, Sphere, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp, color, TAU } from '../paint.js'
import { expression } from './acting.js'
import { Model } from './art.js'
import { digit } from './extremities.js'
import { terrainY } from './grove.js'
import { individuality } from './individuality.js'
import { height } from './map.js'
import { person } from './people.js'
import { portrait, skins } from './portrait.js'
import { assign, blink, drift, pivot, pulse } from './rig.js'
import { rings, sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const x = -9.5
const z = 35
const yaw = 1.43
export const blueDrinkerPeriod = 13.6
const scale = 1.81
const sip = (t) => pulse(t % blueDrinkerPeriod, 0.34, 1.43, 3.1, 4.68)
const release = (t) => pulse(t % blueDrinkerPeriod, 4.54, 5.49, 7.1, 10.45)
const vec = (p) => new Vector3(...p)
const identity = new Matrix4()

// Stations measured along the spout towards the blunt end: centre height,
// vertical radius and depth. The top expands faster than the underside.
const profiles = [
  [0, 0, 0.0095, 0.0108],
  [0.026, 0.036, 0.023, 0.023],
  [0.085, 0.095, 0.041, 0.046],
  [0.17, 0.155, 0.065, 0.077],
  [0.275, 0.204, 0.095, 0.103],
  [0.385, 0.237, 0.122, 0.122],
  [0.503, 0.271, 0.152, 0.145],
  [0.603, 0.283, 0.168, 0.155],
  [0.673, 0.277, 0.149, 0.145],
  [0.719, 0.259, 0.103, 0.106],
  [0.749, 0.248, 0.052, 0.065],
  [0.763, 0.238, 0, 0],
]
const end = profiles.at(-1)[0]

function profile(s) {
  const i = Math.min(
    profiles.length - 2,
    Math.max(0, profiles.findIndex(([z]) => z >= Math.min(end, s)) - 1)
  )
  const a = profiles[Math.max(0, i - 1)]
  const b = profiles[i]
  const c = profiles[i + 1]
  const d = profiles[Math.min(profiles.length - 1, i + 2)]
  const h = c[0] - b[0]
  const t = clamp((s - b[0]) / h)
  return b
    .slice(1)
    .map(
      (p, j) =>
        p +
        (c[j + 1] - p) * t * t * (3 - 2 * t) +
        h *
          t *
          (1 - t) *
          (((1 - t) * (c[j + 1] - a[j + 1])) / (c[0] - a[0]) - (t * (d[j + 1] - p)) / (d[0] - b[0]))
    )
}

function surface(s, a) {
  const [y, vertical, depth] = profile(s)
  const ripple = 1 + 0.038 * Math.sin(3 * a + 8 * s) + 0.017 * Math.sin(6 * a - 21 * s)
  return new Vector3(
    -depth * Math.sin(a) * ripple + 0.022 * Math.sin(4.4 * s),
    y + vertical * Math.cos(a) * ripple,
    s
  )
}

function normal(s, a) {
  const along = surface(s + 0.0003, a).sub(surface(s - 0.0003, a))
  return surface(s, a + 0.002)
    .sub(surface(s, a - 0.002))
    .cross(along)
    .normalize()
}

function onShell(s, a, offset = 0) {
  return surface(s, a).addScaledVector(normal(s, a), offset)
}

// The other sitter's palm approaches the broad end above the near hand.
// This is a contact point on the varnished surface.
const partnerTouch = [0.673, 1.145]

export function blueDrinkerGrip(vessel, out = new Vector3(), outward, along) {
  vessel.updateWorldMatrix(true, false)
  const [s, a] = partnerTouch
  if (outward) outward.copy(normal(s, a)).transformDirection(vessel.matrixWorld)
  if (along)
    along
      .copy(surface(s - 0.003, a))
      .sub(surface(s + 0.003, a))
      .transformDirection(vessel.matrixWorld)
  return out.copy(surface(s, a)).applyMatrix4(vessel.matrixWorld)
}

function blueVessel(w, o) {
  const m = new Model(w, 792, 861, 'Чешуйчатый синий сосуд')
  const navy = color(0x102635)
  const blue = color(0x193e55)
  const grey = color(0x768c87)
  const black = color(0x142624)
  const shellTint = (x, y, z) => {
    const [mid, radius] = profile(z)
    const light = clamp(((y - mid) / Math.max(radius, 0.01) + 1) * 0.53)
    return navy
      .clone()
      .lerp(blue, 0.24 + 0.55 * light)
      .lerp(black, clamp((z - 0.24) * 1.85) * (1 - 0.55 * light))
      .multiplyScalar(
        1 +
          0.051 * Math.sin(x * 195 + 28 * y) * Math.cos(z * 173 - 11 * y) +
          0.052 * Math.cos(z * 36 + 12 * x + 22 * y) +
          0.034 * Math.sin(65 * y - 108 * z)
      )
  }
  const sides = w.cpu ? 40 : 76
  const rows = w.cpu ? 43 : 84
  // The short inner return leaves an actual aperture at the spout.
  const sections = [
    [0.033, 0.0028, 0.0031],
    [0.012, 0.0067, 0.0065],
    [0.002, 0.0065, 0.0072],
    ...Array.from({ length: rows }, (_, j) => [end * (j / (rows - 1)) ** 1.22]),
  ]
  rings(
    m,
    sections.length,
    sides,
    (j, a) => {
      const [s, innerY, innerX] = sections[j]
      if (j > 2) return surface(s, a).toArray()
      return [-innerX * Math.sin(a), s * 0.86 + innerY * Math.cos(a), s]
    },
    (x, y, z, i) => {
      const tint = shellTint(x, y, z)
      return i < 2 * sides ? tint.lerp(black, 0.81) : tint
    }
  )

  // Overlapping scalloped edges grow broader and darker towards the bulge.
  // Their width follows the circumference on the underside as well.
  const courses = [0.051, 0.083, 0.119, 0.161, 0.207, 0.263, 0.327, 0.402, 0.489, 0.586, 0.671]
  for (const [row, s] of courses.entries()) {
    const [, rise, depth] = profile(s)
    const number = Math.round(7 - 3 * s + (51 * (rise + depth)) / 2)
    const width = TAU / number
    for (let j = 0; j < number; j++) {
      const centre = width * (j + (row % 2) * 0.5 + 0.065 * Math.sin(j * 7.9 + row * 2.1))
      const length = (courses[row + 1] ?? 0.739) - s
      const points = Array.from({ length: 9 }, (_, i) => {
        const u = i / 8
        const curve = Math.sin(Math.PI * u) ** 0.84
        const at = s - 0.67 * length * curve + 0.004 * Math.sin(j * 3 + row)
        return onShell(at, centre + width * (u - 0.5) * 1.045, 0.0008).toArray()
      })
      const gain = (1 - clamp((s - 0.19) * 2.02)) * (0.53 + 0.19 * Math.cos(j * 2.62 + row * 4.7))
      const r = 0.00145 + 0.0018 * gain
      const edge = shellTint(...points[4]).lerp(grey, gain)
      m.curl(points, [0.0005, r * 0.83, r, r * 0.79, 0.0006], edge, w.cpu ? 10 : 17, w.cpu ? 5 : 7)
    }
  }

  // Irregular russet lobes behind the far rim. Their volume continues on
  // the hidden side, where the photograph gives no distinct contour.
  const red = color(0x6e3525)
  const auburn = color(0x462f20)
  const ochre = color(0xa66846)
  for (const [j, [a, length, width]] of [
    [-0.94, 0.127, 0.031],
    [-0.51, 0.175, 0.042],
    [0.08, 0.194, 0.052],
    [0.63, 0.128, 0.046],
    [1.56, 0.059, 0.037],
    [2.43, 0.105, 0.045],
    [3.1, 0.095, 0.041],
    [4.13, 0.097, 0.038],
  ].entries()) {
    const root = surface(0.681, a)
    const direction = new Vector3(
      -0.86 * Math.sin(a),
      Math.cos(a),
      0.34 + 0.19 * Math.sin(3 * a)
    ).normalize()
    sweep(
      m,
      Array.from({ length: 12 }, (_, i) => {
        const t = i / 11
        const p = root.clone().addScaledVector(direction, -0.033 + (length + 0.033) * t)
        p.z += 0.035 * Math.sin(Math.PI * t)
        const r = width * (0.68 + 0.32 * t) * Math.sin(Math.PI * t) ** 0.58
        return [...p, Math.max(0.0007, r), Math.max(0.0007, 0.68 * r)]
      }),
      (x, y, z) =>
        red
          .clone()
          .lerp(auburn, clamp((0.71 - z) * 4 + 0.19))
          .lerp(ochre, clamp(0.34 + 0.31 * Math.sin(134 * x + 95 * y + 23 * j)) * 0.38),
      w.cpu ? 12 : 19,
      [0, 0, 1]
    )
  }
  const vessel = m.place()
  o.add(vessel)
  vessel.matrixAutoUpdate = false
  return vessel
}

function hinge(begin, joint, tip) {
  return joint.clone().sub(begin).cross(tip.clone().sub(joint)).normalize()
}

function segment(begin, tip, across) {
  const along = tip.clone().sub(begin).normalize()
  return new Matrix4()
    .makeBasis(along, new Vector3().crossVectors(across, along), across)
    .setPosition(begin)
}

function limb(begin, joint, tip, id) {
  const p = vec(begin)
  const j = vec(joint)
  const e = vec(tip)
  const n = hinge(p, j, e)
  const top = segment(p, j, n).invert()
  const bottom = segment(j, e, n).invert()
  const upper = p.distanceTo(j)
  const lower = j.distanceTo(e)
  return {
    id,
    begin: p,
    end: e,
    pose(b, start, tip, pole) {
      const axis = tip.clone().sub(start)
      const reach = axis.length()
      axis.divideScalar(reach)
      const a = (upper * upper - lower * lower + reach * reach) / (2 * reach)
      const elbow = start
        .clone()
        .addScaledVector(axis, a)
        .addScaledVector(
          pole.clone().addScaledVector(axis, -pole.dot(axis)).normalize(),
          Math.sqrt(Math.max(0, upper * upper - a * a))
        )
      const plane = hinge(start, elbow, tip)
      b[id].copy(segment(start, elbow, plane)).multiply(top)
      b[id + 1].copy(segment(elbow, tip, plane)).multiply(bottom)
    },
  }
}

function withoutOriginalFaceAndHands(g) {
  const { joints } = g.attributes
  const body = new BufferGeometry()
  const indices = []
  const vertices = new Map()
  for (let i = 0; i < g.index.count; i += 3) {
    const tri = [g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2)]
    if (
      tri.every((v) => {
        const a = joints.getX(v)
        const b = joints.getY(v)
        return (
          (a >= 3 && a <= 12 && (b === 2 || (b >= 3 && b <= 12))) ||
          ((a === 15 || a === 18) && (a === b || b >= 25))
        )
      })
    )
      continue
    for (const v of tri) {
      if (!vertices.has(v)) vertices.set(v, vertices.size)
      indices.push(vertices.get(v))
    }
  }
  body.setIndex(indices)
  for (const [name, attr] of Object.entries(g.attributes)) {
    const array = new attr.array.constructor(attr.itemSize * vertices.size)
    for (const [a, b] of vertices) {
      for (let i = 0; i < attr.itemSize; i++)
        array[b * attr.itemSize + i] = attr.array[a * attr.itemSize + i]
    }
    body.setAttribute(name, new BufferAttribute(array, attr.itemSize, attr.normalized))
  }
  return body
}

function softenShoulders(body, geometry, b) {
  const { position, joints } = geometry.attributes
  const p = new Vector3()
  const centre = new Vector3()
  for (const { shoulder, elbow, id, d } of body.arms) {
    const from = vec(shoulder)
    const along = vec(elbow).sub(from)
    const length = along.length()
    along.divideScalar(length)
    for (let i = 0; i < position.count; i++) {
      const first = joints.getX(i)
      const second = joints.getY(i)
      if (![1, 2, id].includes(first)) continue
      p.fromBufferAttribute(position, i)
      if (p.x * d < 0.075) continue
      if (first === id) {
        const distance = centre.copy(p).sub(from).dot(along)
        const centreline =
          MathUtils.smoothstep(distance, -0.047, 0.044) *
          (1 - MathUtils.smoothstep(distance, 0.13, length * 0.67))
        centre.copy(from).addScaledVector(along, distance)
        const inner = MathUtils.smoothstep((centre.x - p.x) * d, -0.028, 0.038)
        p.lerp(centre, 0.49 * centreline * inner)
      } else if (second <= 2 || second === id) {
        const crease = Math.exp(
          -(
            ((p.x - from.x * 0.87) / 0.045) ** 2 +
            ((p.y - from.y + 0.038) / 0.076) ** 2 +
            ((p.z - from.z - 0.041) / 0.072) ** 2
          )
        )
        p.x -= d * 0.027 * crease
      }
      position.setXYZ(i, p.x, p.y, p.z)
    }
  }
  // Keep the deltoid blended to the chest with the arms raised. In the
  // seated bind the axillary contour was made for lowered elbows.
  const links = new Map()
  const morph = new Map()
  const inverse = new Map()
  const blend = new Matrix4()
  for (let i = 0; i < position.count; i++) {
    const first = joints.getX(i)
    const second = joints.getY(i)
    if (![1, 2, 13, 16].includes(first) || second === 3) continue
    p.fromBufferAttribute(position, i)
    if (p.y < body.pelvis + 0.26 || Math.abs(p.x) < 0.059) continue
    const arm = body.arms[p.x < 0 ? 0 : 1]
    const weight = joints.getZ(i) / 255
    for (let j = 0; j < 16; j++)
      blend.elements[j] = MathUtils.lerp(b[first].elements[j], b[second].elements[j], weight)
    p.applyMatrix4(blend)
    const shoulder = vec(arm.shoulder).applyMatrix4(b[2])
    const distance = p.distanceTo(shoulder)
    if (distance > 0.18 || Math.abs(blend.determinant()) < 0.11) continue
    morph.set(i, { point: p.clone(), amount: 0.49 * (1 - MathUtils.smoothstep(distance, 0.114, 0.18)) })
    inverse.set(i, blend.clone().invert())
    links.set(i, new Set())
  }
  const index = geometry.index
  for (let i = 0; i < index.count; i += 3) {
    const tri = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    for (const v of tri) {
      if (!links.has(v)) continue
      for (const n of tri) if (v !== n && morph.has(n)) links.get(v).add(n)
    }
  }
  for (let pass = 0; pass < 20; pass++) {
    const targets = new Map()
    for (const [i, { point, amount }] of morph) {
      const neighbours = links.get(i)
      if (neighbours.size < 3) continue
      p.set(0, 0, 0)
      for (const neighbour of neighbours) p.add(morph.get(neighbour).point)
      targets.set(
        i,
        p
          .divideScalar(neighbours.size)
          .lerp(point, 1 - amount)
          .clone()
      )
    }
    for (const [i, p] of targets) morph.get(i).point.copy(p)
  }
  for (const [i, { point }] of morph) position.setXYZ(i, ...point.applyMatrix4(inverse.get(i)))
  geometry.computeVertexNormals()
}

function shapedHand(m, arm) {
  const near = arm.d < 0
  const s = near ? 0.546 : 0.328
  const a = near ? 2.14 : 3.51
  const alongZ = near ? 0.38 : -0.055
  const around = near ? -4.25 : -7.35
  const modelPoint = (l, cross, off) =>
    onShell(s + alongZ * l + cross, a + around * l + cross * (near ? 2 : -1), off)
  const root = modelPoint(-0.071, 0, 0.061)
  const base = modelPoint(-0.044, 0, 0.029)
  const fallback = new Vector3(0, 1, 0)
  const start = m.shapes.length
  const back = normal(s, a)
  const palm = [
    [root.clone().lerp(base, -0.3), 0.02, 0.015],
    [root, 0.023, 0.019],
    [base, 0.032, 0.025],
    [modelPoint(-0.026, 0, 0.024), 0.04, 0.0185],
    [modelPoint(-0.001, 0, 0.0205), 0.043, 0.0175],
    [modelPoint(0.016, 0.002, 0.019), 0.041, 0.015],
    [modelPoint(0.029, 0.002, 0.018), 0.032, 0.01],
    [modelPoint(0.041, 0.002, 0.016), 0.013, 0.006],
  ]
  sweep(
    m,
    palm.map(([p, r, d]) => [...p, r, d]),
    skins[0],
    18,
    back.toArray()
  )
  nativePalm(m.shapes[start], casting(m), 18, arm.d)
  for (let j = 0; j < 4; j++) {
    const lateral = (j - 1.5) * 0.019
    const length = (near ? [0.064, 0.084, 0.09, 0.079] : [0.076, 0.088, 0.082, 0.064])[j]
    const radius = 0.0102 - 0.00047 * (near ? 3 - j : j)
    const finger = (t) =>
      modelPoint(
        0.027 + length * t,
        lateral * (1 + (near ? 0.32 : 0.22) * t) + (near ? 0.008 : -0.002) * t,
        radius + 0.009 + 0.003 * Math.sin(t * 8.6) - 0.004 * t
      ).toArray()
    digit(m, finger, radius, skins[0], back.toArray(), 0.86, 1, near ? 4 - j : 1 + j)
  }
  const sign = near ? -1 : 1
  const thumb = (t) =>
    modelPoint(
      -0.029 + 0.069 * t,
      sign * (0.024 + t * 0.051 - 0.014 * t ** 3),
      0.028 + 0.009 * Math.sin(Math.PI * t) - 0.012 * t
    )
  sweep(
    m,
    [
      [...modelPoint(-0.037, sign * 0.013, 0.029), 0.018, 0.016],
      [...thumb(0.12), 0.022, 0.018],
      [...thumb(0.3), 0.017, 0.014],
      [...thumb(0.48), 0.011, 0.01],
    ],
    skins[0],
    13,
    back.toArray()
  )
  digit(m, (t) => thumb(0.22 + 0.78 * t).toArray(), 0.014, skins[0], back.toArray(), 0.86, 1, 0)
  const bind = new Matrix4().makeTranslation(...vec(arm.wrist).sub(root))
  for (const g of m.shapes.slice(start)) g.applyMatrix4(bind)
  assign(m, start, arm.finger)
  return {
    root,
    source: bind.invert(),
    pole: near ? new Vector3(-1.32, -0.71, 0.61) : new Vector3(1.55, -0.84, 0.5),
  }
}

export function blueDrinker(w, o) {
  const a = o.actor
  const reference = person(
    {
      ...w,
      scene: new Group(),
      cast: [],
      poses: new Map(),
      blocks: [],
      block() {},
    },
    a.u,
    a.v,
    1,
    0,
    'sit',
    0,
    0,
    0,
    0,
    false
  )
  const body = { ...reference.actor.body }
  const m = new Model(w, 783, 889, 'Пьющий из синего сосуда')
  const { origin, angles } = body.face
  portrait(m, origin, 0, angles, {
    size: 0.139,
    length: 0.72,
    wig: 0x87704b,
    skin: skins[0],
  })
  m.wash(m.shapes[0], [782, 865, 16, 20], 0.1)
  const hands = body.arms.map((arm) => ({
    ...shapedHand(m, arm),
    ...limb(arm.shoulder, arm.elbow, arm.wrist, arm.id),
    finger: arm.finger,
  }))
  // The original figure still owns its cast entry and paint/voice seed.
  for (const [key, cached] of w.poses) if (cached === o) w.poses.set(key, o.clone(false))
  const paint = m.place()
  o.geometry = mergeGeometries([withoutOriginalFaceAndHands(reference.geometry), paint.geometry])
  paint.removeFromParent()
  Object.assign(m.faces[0], {
    voice: ['sigh', 5.6, 0.067, blueDrinkerPeriod, 0.94],
    breathPeriod: blueDrinkerPeriod,
    breathAt: 5.43,
  })
  body.face = m.faces[0]
  o.geometry.sitter = body
  o.name = m.name
  a.body = body
  a.carrier = true
  a.pose = 'sit'
  individuality(a)
  o.rotation.set(0, yaw, 0)
  o.scale.setScalar(scale)
  o.position.set(x, 0, z)

  const { b } = a
  const fixed = b.map((j) => j.clone())
  const chest = new Matrix4()
  const head = new Matrix4()
  const neck = [origin[0], origin[1] - 0.134, origin[2] - 0.036]
  const restPelvis = [body.hips, body.pelvis, 0]
  const lip = new Vector3(0, -0.501, 0.702).multiplyScalar(body.face.h).applyMatrix4(body.face.frame)
  const nozzle = new Vector3()
  const roll = new Matrix4()
  const eye = new Vector3()
  const fixation = new Vector3()
  const pose = new Matrix4()
  const vessel = blueVessel(w, o)
  const ground = w.height ?? height
  const floor = (x, z) => (w.ground ? terrainY(w.ground, x, z) : ground(x, z))
  const { position, joints } = o.geometry.attributes
  const sample = new Vector3()

  function gap(ids, matrices) {
    let low = Infinity
    for (const i of ids) {
      const j = joints.getX(i)
      const k = joints.getY(i)
      sample.fromBufferAttribute(position, i)
      const p = sample.clone().applyMatrix4(matrices[j] ?? identity)
      if (j !== k) p.lerp(sample.applyMatrix4(matrices[k] ?? identity), joints.getZ(i) / 255)
      p.applyMatrix4(o.matrixWorld)
      low = Math.min(low, p.y - floor(p.x, p.z))
    }
    return low
  }
  const hips = []
  const soles = [[], []]
  for (let i = 0; i < position.count; i++) {
    const j = joints.getX(i)
    if (j === 1 && position.getY(i) < body.pelvis && position.getZ(i) < 0.08) hips.push(i)
    if (j === 21 || j === 24) soles[j === 21 ? 0 : 1].push(i)
  }
  function fitGround() {
    for (let i = 19; i <= 24; i++) fixed[i].identity()
    o.position.y = floor(x, z)
    o.updateWorldMatrix(true, false)
    // The thigh weights lift the seat as the knees fold. Measure again
    // in the loaded pose and plant both feet at the corrected height.
    for (let pass = 0; pass < 2; pass++) {
      o.position.y += 0.002 - gap(hips, fixed)
      o.updateWorldMatrix(true, false)
      plantFeet()
    }
    if (w.blocks?.[a.collider]) {
      w.blocks[a.collider][0] = x + 0.21
      w.blocks[a.collider][1] = z
      w.blocks[a.collider][2] = 0.4
    }
    o.boundingSphere = new Sphere(new Vector3(0, 0.48, 0.18), 1.11)
  }

  function plantFeet() {
    for (const [i, leg] of body.legs.entries()) {
      const near = leg.d < 0
      const chain = limb(leg.hip, leg.knee, leg.ankle, leg.thigh)
      const ankle = new Vector3(near ? -0.16 : 0.235, 0.049, near ? 0.602 : 0.795)
      const pole = near ? new Vector3(-0.18, 0.98, 0.045) : new Vector3(0.96, 0.49, 0.06)
      for (let pass = 0; pass < 2; pass++) {
        const delta = ankle.clone().sub(chain.end)
        pivot(
          fixed[leg.thigh + 2],
          identity,
          leg.ankle,
          near ? 0.0 : -0.38,
          near ? -0.16 : 0.27,
          near ? 0.015 : -0.09,
          delta.x,
          delta.y,
          delta.z
        )
        if (!pass) ankle.y += (0.002 - gap(soles[i], fixed)) / scale
      }
      chain.pose(fixed, chain.begin, ankle, pole)
    }
  }

  function fit(t, visitor) {
    const drink = sip(t)
    const exhale = release(t)
    const attention = a.noticedAt == null ? 0 : pulse(t - a.noticedAt, 0.04, 0.42, 1.38, 2.14)
    const glance = (0.1 + 0.9 * exhale) * attention
    const air = b[31].elements[7]
    pivot(
      chest,
      identity,
      restPelvis,
      -0.144 - 0.016 * drink + 0.024 * exhale,
      -0.115,
      0.062,
      0,
      0.004 * air,
      0
    )
    const aim = visitor
      ? o.worldToLocal(eye.copy(visitor)).sub(sample.fromArray(origin))
      : eye.set(0, 0, 1)
    const tilt = -1.102 - angles[0] - 0.061 * drink + 0.12 * exhale
    const turn = 0.054 - angles[1]
    const bank = -0.025 - angles[2] + (0.021 * a.phase) / TAU
    pivot(head, chest, neck, tilt, turn, bank)
    const mouth = nozzle.copy(lip).applyMatrix4(head)
    if (glance > 0 && exhale > 0) {
      // A glance after the sip changes the head, not the shared load.
      const lookAway = glance * exhale
      pivot(
        head,
        chest,
        neck,
        tilt + 0.109 * lookAway,
        turn + 0.107 * lookAway * clamp(Math.atan2(aim.x, aim.z), -1, 1),
        bank
      )
    }
    // The lips release the spout while the wrists keep their contact.
    roll
      .makeRotationZ(0.019 * drink - 0.091 * exhale)
      .multiply(pose.makeRotationX(-0.014 * drink + 0.141 * exhale))
    roll.setPosition(
      mouth.x + 0.007 * exhale,
      mouth.y + 0.016 + 0.014 * exhale + 0.002 * drink,
      mouth.z + 0.008 + 0.017 * exhale
    )
    b[1].identity()
    b[2].copy(chest)
    b[3].copy(head)
    const look = surface(...partnerTouch)
      .applyMatrix4(roll)
      .applyMatrix4(head.clone().invert())
      .applyMatrix4(body.face.inverse)
      .sub(sample.set(0, body.face.eyeline * body.face.h, 0.76 * body.face.h))
    const wander = 0.09 * drift(t, a.id, 13, 3.71)
    expression(
      b,
      body.face,
      blink(t, a.id),
      clamp((0.54 * look.x) / look.length() + wander + 0.51 * glance * clamp(aim.x, -1, 1), -1, 1),
      clamp((0.66 * look.y) / look.length() - 0.2 * glance, -1, 1),
      0.17 * exhale - 0.13 * drink,
      0.075 * exhale,
      0.18 * drink + 0.26 * exhale,
      0.1 + 0.1 * drink
    )
    for (const hand of hands) {
      const target = hand.root.clone().applyMatrix4(roll)
      hand.pose(b, hand.begin.clone().applyMatrix4(chest), target, hand.pole)
      b[hand.id + 2].copy(b[hand.id + 1])
      b[hand.finger].copy(roll).multiply(hand.source)
    }
    for (let i = 19; i <= 24; i++) b[i].copy(fixed[i])
  }

  a.study = (t) => ({ fix: 0.64 * sip(t) + 0.12 * release(t), breath: 0.24 * release(t) - 0.14 * sip(t) })
  a.focusTarget = () => blueDrinkerGrip(vessel, fixation)
  a.fitGround = fitGround
  fitGround()
  fit(0)
  softenShoulders(body, o.geometry, b)
  supportedPose(w, a, (_, t, eye) => fit(t, eye))
  const primaryHand = hands[0]
  const handToVessel = primaryHand.source.clone().invert()
  const follow = () => {
    vessel.matrix.copy(b[primaryHand.finger]).multiply(handToVessel)
    vessel.matrixWorldNeedsUpdate = true
  }
  w.afterHands.push(follow)
  follow()
  return {
    vessel,
    grip: (out, outward, along) => blueDrinkerGrip(vessel, out, outward, along),
    lip: (out = new Vector3()) => o.localToWorld(out.copy(lip).applyMatrix4(b[3])),
  }
}
