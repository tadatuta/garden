import { casting } from './cast.js'
import { nativePalm } from './nativeHand.js'
import { BufferAttribute, Group, MathUtils, Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp, color } from '../paint.js'
import { expression } from './acting.js'
import { Model } from './art.js'
import { digit, hand } from './extremities.js'
import { person } from './people.js'
import { portrait } from './portrait.js'
import { assign, bind, blink, pivot, pulse } from './rig.js'
import { placeParts, rings, surfaceSampler, sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const point = (p) => new Vector3(...p)
const identity = new Matrix4()
const skin = 0xedd8b9
const scale = 1.81
const yaw = 1.12
const period = 13.8
const paintedScale = 0.00225

function frame(start, end, side) {
  const along = end.clone().sub(start).normalize()
  return new Matrix4().makeBasis(along, new Vector3().crossVectors(side, along), side).setPosition(start)
}

function chain(start, middle, end) {
  const a = point(start),
    b = point(middle),
    c = point(end)
  const side = b.clone().sub(a).cross(c.clone().sub(b)).normalize()
  const upper = frame(a, b, side).invert()
  const lower = frame(b, c, side).invert()
  const first = a.distanceTo(b),
    second = b.distanceTo(c)
  return {
    bend(from, to, pole) {
      const axis = to.clone().sub(from)
      const span = axis.length()
      axis.divideScalar(span)
      const along = (first * first - second * second + span * span) / (2 * span)
      return from
        .clone()
        .addScaledVector(axis, along)
        .addScaledVector(
          pole.clone().addScaledVector(axis, -axis.dot(pole)).normalize(),
          Math.sqrt(Math.max(0, first * first - along * along))
        )
    },
    set(bones, index, from, joint, to) {
      const n = joint.clone().sub(from).cross(to.clone().sub(joint)).normalize()
      bones[index].copy(frame(from, joint, n)).multiply(upper)
      bones[index + 1].copy(frame(joint, to, n)).multiply(lower)
    },
  }
}

// Retain the continuous torso, arm and leg skins. Replace the generic
// portrait and hands with this figure's pale upturned face and splayed grip.
function bodySkin(source) {
  const geometry = source.clone()
  const { joints } = source.attributes
  const map = new Map(),
    indices = []
  const use = (i) => {
    const joint = joints.getX(i)
    return joint < 3 || (joint > 12 && joint !== 15 && joint !== 18)
  }
  for (let j = 0; j < source.index.count; j += 3) {
    const face = [source.index.getX(j), source.index.getX(j + 1), source.index.getX(j + 2)]
    if (!face.some(use)) continue
    for (const index of face) {
      if (!map.has(index)) map.set(index, map.size)
      indices.push(map.get(index))
    }
  }
  for (const [name, attr] of Object.entries(source.attributes)) {
    const data = new attr.array.constructor(map.size * attr.itemSize)
    for (const [old, index] of map)
      for (let j = 0; j < attr.itemSize; j++)
        data[index * attr.itemSize + j] = attr.array[old * attr.itemSize + j]
    geometry.setAttribute(name, new BufferAttribute(data, attr.itemSize, attr.normalized))
  }
  geometry.setIndex(indices)
  return geometry
}

function partedLips(m, skull, face) {
  const h = face.h
  const head = face.frame.clone().multiply(new Matrix4().makeScale(0.975 * h, h, h))
  const inverse = head.clone().invert()
  const depth = surfaceSampler(skull.clone().applyMatrix4(inverse), -0.63, -0.39)
  const centre = -0.49
  const width = 0.219,
    height = 0.055
  const start = m.shapes.length
  const patch = (angle, r, offset) => {
    const x = width * r * Math.sin(angle)
    const y = centre + height * r * Math.cos(angle) - 0.013 * (x / width) ** 2 + 0.025 * x
    return [x, y, depth(x, y, 0.689) + offset]
  }
  const sides = m.world.cpu ? 28 : 43
  rings(
    m,
    5,
    sides,
    (j, a) => patch(a, j / 4, 0.005),
    () => color(0x6c3428)
  )
  const boundary = rings(
    m,
    8,
    sides,
    (j, a) => patch(a, 0.89 + (0.52 * j) / 7, 0.009 + 0.032 * Math.sin((Math.PI * j) / 7)),
    (x, y, z, i) =>
      color(y > centre ? 0xa5715a : 0xbf8a76).lerp(color(skin), (Math.floor(i / sides) / 7) ** 2)
  )
  bind(boundary, 3, 11, (_, y) => clamp(0.4 + (centre - y) * 6))
  m.curl(
    Array.from({ length: 9 }, (_, j) => {
      const x = (j - 4) * 0.031,
        y = centre + 0.009 + 0.021 * Math.sqrt(1 - (x / 0.163) ** 2)
      return [x, y, depth(x, y, 0.689) + 0.012]
    }),
    [0.002, 0.012, 0.012, 0.002],
    0xe4cdb3,
    18,
    6
  )
  assign(m, start, 3)
  placeParts(m, start, face.origin, face.angles, [0.975 * h, h, h])
}

const painted = (x, y, z = 0) => new Vector3((x - 363) * paintedScale, (576 - y) * paintedScale, z)

// Silhouette berries first, then the blue-lit front and the shaded returns.
// Coordinates are picked on the high-resolution detail of the painting.
const grapes = [
  [355, 213, -0.126, 39, 0.91, 0.39],
  [443, 190, -0.2, 54, 1.03, 0.21],
  [488, 139, -0.15, 52, 1.08, 0.36],
  [574, 139, -0.13, 53, 0.97, 0.33],
  [637, 173, -0.2, 50, 1.13, 0.22],
  [661, 216, -0.17, 48, 1.02, 0.23],
  [666, 274, -0.14, 43, 0.99, 0.29],
  [654, 333, -0.187, 48, 1.08, 0.2],
  [635, 381, -0.16, 46, 1.04, 0.22],
  [608, 423, -0.21, 49, 1.03, 0.23],
  [335, 323, -0.17, 49, 1.09, 0.21],
  [322, 364, -0.16, 43, 1.1, 0.21],
  [339, 417, -0.17, 39, 1.19, 0.26],
  [325, 486, -0.165, 33, 1.28, 0.19],
  [379, 263, -0.108, 39, 1.08, 0.73],
  [448, 248, -0.09, 41, 1.05, 0.51],
  [518, 219, -0.093, 42, 1.04, 0.47],
  [582, 192, -0.145, 43, 1.13, 0.32],
  [631, 251, -0.125, 42, 1.04, 0.24],
  [621, 310, -0.11, 41, 0.94, 0.3],
  [603, 362, -0.106, 43, 0.98, 0.32],
  [552, 403, -0.074, 45, 0.95, 0.37],
  [507, 354, -0.048, 43, 1.07, 0.61],
  [509, 284, -0.054, 41, 1.11, 0.67],
  [432, 301, -0.05, 43, 1.08, 0.88],
  [428, 373, -0.037, 43, 1.03, 0.7],
  [354, 349, -0.111, 41, 1.22, 0.44],
  [377, 411, -0.097, 44, 1.03, 0.36],
  [466, 441, -0.082, 43, 1.01, 0.57],
  [466, 511, -0.092, 44, 1.03, 0.36],
  [534, 491, -0.154, 43, 1.03, 0.56],
  [379, 482, -0.145, 41, 1.18, 0.25],
  [443, 528, -0.176, 40, 0.91, 0.28],
  [404, 202, -0.26, 43, 1.12, 0.24],
  [535, 149, -0.3, 49, 1.09, 0.27],
  [597, 168, -0.301, 51, 1.03, 0.21],
  [480, 246, -0.31, 54, 1.02, 0.28],
  [556, 230, -0.379, 49, 1.12, 0.24],
  [622, 253, -0.3, 50, 1.08, 0.24],
  [641, 321, -0.29, 49, 1.03, 0.18],
  [552, 319, -0.389, 54, 1.19, 0.28],
  [474, 302, -0.33, 53, 1.05, 0.41],
  [393, 309, -0.285, 49, 1.05, 0.31],
  [397, 392, -0.265, 44, 1.14, 0.23],
  [468, 382, -0.346, 52, 1.14, 0.39],
  [550, 399, -0.304, 49, 1.25, 0.22],
  [517, 455, -0.297, 48, 1.04, 0.31],
  [449, 465, -0.248, 48, 0.99, 0.25],
  [568, 343, -0.137, 46, 1.17, 0.29],
  [564, 266, -0.149, 46, 1.14, 0.31],
  [569, 449, -0.151, 38, 1.09, 0.31],
]

function bunch(w) {
  const m = new Model(w, 943, 787, 'Наклонённая синяя гроздь')
  const indigo = color(0x0e273e),
    blue = color(0x215981),
    bloom = color(0x819eae)
  const stalk = (nodes, radii, tint) =>
    m.curl(
      nodes.map(([x, y, z]) => painted(x, y, z).toArray()),
      radii,
      tint,
      19,
      w.cpu ? 8 : 13
    )
  stalk(
    [
      [490, 625, -0.21],
      [504, 574, -0.214],
      [525, 514, -0.21],
      [533, 450, -0.223],
    ],
    [0.053, 0.062, 0.062, 0.041],
    (x, y, z) =>
      color(0x94815a).lerp(color(0xcebc87), clamp((z + 0.272) * 8 + 0.08 * Math.sin(990 * x + 7 * y)))
  )
  stalk(
    [
      [523, 522, -0.224],
      [520, 439, -0.25],
      [521, 343, -0.233],
      [512, 262, -0.21],
      [551, 156, -0.21],
    ],
    [0.04, 0.038, 0.025, 0.019, 0.007],
    0x655e3e
  )
  const shapes = []
  for (let i = 0; i < grapes.length; i++) {
    const [x, y, z, r, elongation, light] = grapes[i]
    const centre = painted(x, y, z),
      radius = r * paintedScale
    const size = [radius, radius * elongation, radius * (0.83 + 0.14 * Math.sin(i * 2.03))]
    if (i % 3 === 0)
      stalk(
        [
          [518, y + 52, -0.235],
          [0.54 * x + 239, y + 29, 0.5 * (z - 0.22)],
          [x, y, z],
        ],
        [0.008, 0.007, 0.003],
        0x62593e
      )
    const berry = m.oval(
      centre.toArray(),
      size,
      (x, y, z) => {
        const u = (x - centre.x) / size[0],
          v = (y - centre.y) / size[1],
          f = (z - centre.z) / size[2]
        const powder = Math.exp(
          -(((u + 0.33) / 0.65) ** 2 + ((v - 0.37) / 0.67) ** 2 + ((f - 0.73) / 1.2) ** 2)
        )
        const grain = Math.sin(42 * u + 21.9 * v + i) * Math.cos(13.8 * u - 38.2 * v + f * 7)
        return indigo
          .clone()
          .lerp(blue, (0.25 + 0.56 * light) * (0.72 + 0.25 * v + 0.19 * Math.max(0, f)))
          .lerp(bloom, (0.023 + 0.29 * light) * powder)
          .multiplyScalar(0.9 + 0.1 * v + 0.038 * grain)
      },
      [],
      w.cpu ? 17 : 27
    )
    shapes.push(berry)
  }
  const surface = mergeGeometries(shapes)
  const front = surfaceSampler(surface, -0.12, 1.24)
  surface.dispose()
  const model = m.place()
  const [upperX, upperY, upperZ, upperR] = grapes[0]
  const r = upperR * paintedScale
  const upper = painted(upperX - upperR * 0.81, upperY + upperR * 0.22, upperZ + r * 0.43)
  const stem = painted(490, 625, -0.21)
  return { model, front, upper, stem }
}

function raisedHand(m, wrist, grapeSurface) {
  const start = m.shapes.length
  const nearPalm = new Vector3(0, 0, 1)
  const toBind = new Matrix4()
    .makeRotationY(-yaw)
    .multiply(new Matrix4().makeScale(1 / scale, 1 / scale, 1 / scale))
  toBind.setPosition(...wrist)
  const rows = [
    [353, 588, 0.006, 0.023, 0.022],
    [363, 576, 0.0, 0.026, 0.023],
    [371, 557, -0.001, 0.035, 0.021],
    [378, 537, 0.001, 0.042, 0.022],
    [392, 516, 0.003, 0.042, 0.018],
    [406, 504, 0.005, 0.035, 0.012],
    [412, 497, 0.005, 0.02, 0.006],
  ]
  const colour = color(skin),
    halfTone = color(0xc28f6b)
  sweep(
    m,
    rows.map(([x, y, z, a, b]) => [...painted(x, y, z).toArray(), a * scale, b * scale]),
    (x, y, z) => colour.clone().lerp(halfTone, clamp((0.035 - z) * 6)),
    m.world.cpu ? 14 : 22,
    nearPalm.toArray()
  )
  nativePalm(m.shapes[start], casting(m), m.world.cpu ? 14 : 22, -1)
  for (const [finger, x, y, tipX, tipY, bulge, radius] of [
    [1, 377, 501, 431, 430, -1.6, 0.019],
    [2, 394, 505, 447, 422, 0.6, 0.02],
    [3, 408, 513, 455, 437, 2.3, 0.018],
    [4, 420, 521, 448, 464, 3.4, 0.016],
  ]) {
    const tip = painted(tipX, tipY)
    const tipZ = grapeSurface(tip.x, tip.y, 0.012)
    digit(
      m,
      (t) => {
        const p = painted(
          MathUtils.lerp(x, tipX, t) + bulge * Math.sin(Math.PI * t),
          MathUtils.lerp(y, tipY, t)
        )
        const surface = grapeSurface(p.x, p.y, -0.012)
        const bend = MathUtils.smoothstep(t, 0.27, 1)
        p.z = Math.max(surface + radius * (1.03 - 0.88 * t), MathUtils.lerp(0.01, tipZ + 0.002, bend))
        return p.toArray()
      },
      radius,
      skin,
      nearPalm.toArray(),
      0.91,
      1,
      finger
    )
  }
  digit(
    m,
    (t) => painted(359 - 11 * t + 4 * t * t, 545 - 93 * t, 0.025 - 0.029 * t).toArray(),
    0.024,
    skin,
    nearPalm.toArray(),
    0.88,
    1,
    0
  )
  const pieces = m.shapes.slice(start)
  for (const g of pieces) {
    const { position } = g.attributes
    // Flatten the contact pads against the actual faceted berry surfaces.
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i)
      const face = grapeSurface(x, y, -1)
      if (face - z > -0.003 && face - z < 0.065) position.setZ(i, face + 0.0034)
    }
    g.computeVertexNormals()
    g.applyMatrix4(toBind)
  }
  assign(m, start, 15)
  return new Vector3(0.101, 0.215, 0).applyMatrix4(toBind)
}

// The gold bosses are slightly higher on the dense mesh. Fit the two
// contact triangles offline so that entering the garden never needs a ray
// cast per vertex of the shins. The toes follow the slope in either tier.
function fitKneel(cpu, local, bones, leg) {
  const { hip, knee, ankle, thigh, d } = leg
  const fold = chain(hip, knee, ankle)
  // Each row gives the knee pole, ankle and instep pitch. Pin the
  // underside of the foot as well as the kneecap, allowing room for
  // the taller gold bosses between the two contact patches.
  const [joint, ankleTarget, pitch] =
    d < 0
      ? cpu
        ? [[-1.282038, 6.420758, 34.21608], [-1.82705, 7.080989, 34.16], -0.24216]
        : [[-1.303255, 6.422848, 34.222049], [-1.803106, 7.073966, 34.16], -0.232497]
      : cpu
        ? [[-1.197707, 6.386402, 33.410572], [-1.862108, 6.752505, 33.43], 0.274158]
        : [[-1.198293, 6.387634, 33.405551], [-1.864386, 6.761621, 33.43], 0.265519]
  const end = local(point(ankleTarget))
  const from = point(hip)
  const pole = local(point(joint)).sub(from)
  fold.set(bones, thigh, from, fold.bend(from, end, pole), end)
  const turn = (d < 0 ? Math.atan2(0.96, 0.28) : Math.atan2(0.89, 0.46)) - yaw
  pivot(
    bones[thigh + 2],
    identity,
    ankle,
    pitch,
    turn,
    -0.21,
    end.x - ankle[0],
    end.y - ankle[1],
    end.z - ankle[2]
  )
}

export function blueGrapes(w, o) {
  const a = o.actor,
    { b } = a
  // Build from this bind pose regardless of which sitter first populated the pose cache.
  const draft = {
    ...w,
    scene: new Group(),
    cast: [],
    forms: [],
    poses: new Map(),
    blocks: [],
    block() {},
  }
  const source = person(draft, 935, 857, 1, 0, 'kneel', 0)
  const body = { ...source.actor.body, arms: source.actor.body.arms.map((arm) => ({ ...arm })) }
  const { arms, legs, pelvis } = body
  const { origin, angles } = body.face
  const portraitModel = new Model(w, 935, 857, 'У синей грозди')
  portrait(portraitModel, origin, 0, angles, { skin, wig: 0xa08154, size: 0.132, length: 1.02 })
  const skull = portraitModel.shapes[0]
  portraitModel.shapes = portraitModel.shapes.filter((g) => g.attributes.joints.getY(0) !== 10)
  const face = portraitModel.faces[0]
  const hairPoint = new Vector3()
  for (const g of portraitModel.shapes) {
    if (g.attributes.joints.getY(0) !== 2) continue
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      hairPoint.fromBufferAttribute(p, i).applyMatrix4(face.inverse)
      const ends = MathUtils.smoothstep(-hairPoint.y / face.h, 0.25, 1.5)
      hairPoint.x *= 1 - 0.075 * ends
      hairPoint.z -= 0.033 * ends
      hairPoint.y += 0.017 * ends
      hairPoint.applyMatrix4(face.frame)
      p.setXYZ(i, hairPoint.x, hairPoint.y, hairPoint.z)
    }
    g.computeVertexNormals()
  }
  Object.assign(face, { voice: ['sigh', 5.6, 0.057, period, 0.97], breathPeriod: period, breathAt: 3.08 })
  partedLips(portraitModel, skull, face)
  body.face = face
  body.neck = [origin[0], origin[1] - 0.124, origin[2] - 0.019]
  a.body = body
  for (const [key, cached] of w.poses) if (cached === o) w.poses.set(key, o.clone(false))
  a.carrier = true
  if (a.collider === w.blocks?.length - 1) {
    w.blocks.pop()
    delete a.collider
  }
  o.name = portraitModel.name
  o.scale.setScalar(scale)
  o.rotation.set(0, yaw, 0)
  o.position.set(-1.35, 6.24, 33.78)
  o.updateWorldMatrix(true, false)
  const grape = bunch(w)
  const inverse = o.matrixWorld.clone().invert()
  const local = (p) => p.applyMatrix4(inverse)
  const [reach, balance] = arms
  const wrist = local(new Vector3(-0.79, 8.0, 34.14))
  const support = local(new Vector3(-1.39, 7.14, 33.26))
  reach.knuckle = raisedHand(portraitModel, reach.wrist, grape.front).toArray()
  const low = point(balance.wrist)
  const direction = new Vector3(0.052, -0.92, 0.31).applyAxisAngle(new Vector3(0, 1, 0), -yaw).normalize()
  const palms = portraitModel.shapes.length
  hand(
    portraitModel,
    low.clone().addScaledVector(direction, -0.19).toArray(),
    balance.wrist,
    balance.d,
    skin,
    false,
    0.16,
    0.21
  )
  assign(portraitModel, palms, balance.id + 2)
  balance.knuckle = low.clone().addScaledVector(direction, 0.084).toArray()
  for (const g of portraitModel.shapes)
    if (!g.hasAttribute('art'))
      g.setAttribute('art', new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3))
  const flesh = bodySkin(source.geometry)
  o.geometry = mergeGeometries([flesh, portraitModel.mesh(w.flesh).geometry])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  o.geometry.boundingSphere.radius += 0.45
  for (const leg of legs) fitKneel(w.cpu, local, b, leg)
  b[31].identity()

  const raised = chain(reach.shoulder, reach.elbow, reach.wrist)
  const planted = chain(balance.shoulder, balance.elbow, balance.wrist)
  const worldTurn = new Matrix4()
    .makeRotationY(-yaw)
    .multiply(new Matrix4().makeScale(1 / scale, 1 / scale, 1 / scale))
  const fruitRest = worldTurn.clone().setPosition(wrist)
  grape.model.matrixAutoUpdate = false
  o.add(grape.model)
  const berryFocus = painted(431, 259, -0.013)
  a.study = (t) => {
    const within = t % period
    const inspect = pulse(within, 1.78, 3.46, 4.19, 6.38)
    const settle = pulse(within, 7.06, 8.13, 8.78, 10.19)
    return {
      fix: 0.77 * inspect + 0.36 * settle,
      pitch: -0.091 * inspect,
      yaw: 0.056 * settle,
      brow: 0.27 * inspect,
      breath: 0.36 * inspect - 0.28 * settle,
      part: 0.19 * inspect,
      reach: inspect,
    }
  }
  const rest = a.study
  const held = new Matrix4()
  const predicted = new Matrix4()
  const wristPoint = wrist.toArray()
  function rollBunch(matrix, reach) {
    pivot(
      matrix,
      identity,
      wristPoint,
      0.014 * reach,
      0.027 * reach,
      -0.021 * reach,
      -0.007 * reach,
      0.014 * reach,
      0.006 * reach
    )
  }
  function anchor(p, out = new Vector3(), t) {
    if (t === undefined) return out.copy(p).applyMatrix4(grape.model.matrix).applyMatrix4(o.matrixWorld)
    rollBunch(predicted, a.study?.(t)?.reach ?? 0)
    return out.copy(p).applyMatrix4(fruitRest).applyMatrix4(predicted).applyMatrix4(o.matrixWorld)
  }
  a.grapeHold = (out, t) => anchor(grape.upper, out, t)
  a.grapeStem = (out, t) => anchor(grape.stem, out, t)
  a.focusTarget = () => anchor(berryFocus)
  const traveller = new Vector3()
  const look = new Vector3()
  const viewFrame = new Matrix4()
  const wristBind = reach.wrist
  const reachRoot = point(reach.shoulder),
    balanceRoot = point(balance.shoulder)
  const raisedPole = new Vector3(-0.68, -0.58, 0.04)
  const otherPole = new Vector3(1, 0.11, -0.24)
  function pose(actor, t, eye) {
    const cue = actor.study?.(t) ?? rest(t)
    const since = t - (actor.noticedAt ?? -50)
    const glimpse = eye ? pulse(since, 0.09, 0.44, 1.2, 2.35) : 0
    const wave = (2 * Math.PI * (t % period)) / period
    const breath = Math.sin(4 * wave + 0.19 * Math.sin(2 * wave))
    const reachCue = cue.reach ?? 0
    const bend = -0.105 + 0.013 * breath + 0.024 * reachCue
    pivot(b[2], identity, [0, pelvis + 0.17, 0], bend, -0.025 + 0.028 * glimpse, -0.028)
    const head = -0.72 + (cue.pitch ?? 0) + 0.014 * breath
    let turn = -0.29 + (cue.yaw ?? 0)
    let headPitch = head
    let eyesX = 0.54,
      eyesY = 0.15
    if (glimpse) {
      traveller.copy(eye).applyMatrix4(inverse)
      look.subVectors(traveller, point(origin).applyMatrix4(b[2]))
      const turnTo = Math.atan2(look.x, look.z)
      const pitchTo = -Math.atan2(look.y, Math.hypot(look.x, look.z))
      turn += glimpse * clamp(turnTo - turn, -0.36, 0.36)
      headPitch += glimpse * clamp(pitchTo - head, -0.23, 0.25)
      eyesX += glimpse * clamp(turnTo - turn, -0.82, 0.5)
      eyesY += glimpse * clamp(head - pitchTo, -0.78, 0.69)
    }
    pivot(b[3], b[2], body.neck, headPitch - angles[0], turn - angles[1], 0.055 - angles[2])
    b[31].elements[7] = clamp(0.58 * breath + (cue.breath ?? 0), -1, 1)

    // Roll the bunch by its weight. All pads move with the exact same hand
    // transform, while the forearm accommodates the shift at the elbow.
    rollBunch(held, reachCue)
    const fixation = (cue.fix ?? 0) * (1 - glimpse)
    viewFrame.multiplyMatrices(b[3], face.frame).invert()
    look.copy(berryFocus).applyMatrix4(fruitRest).applyMatrix4(held).applyMatrix4(viewFrame)
    eyesX = MathUtils.lerp(eyesX, clamp(Math.atan2(look.x, look.z) * 2.9, -1, 1), fixation)
    eyesY = MathUtils.lerp(
      eyesY,
      clamp(Math.atan2(look.y, Math.hypot(look.x, look.z)) * 2.0, -1, 1),
      fixation
    )
    expression(b, face, blink(t, actor.id), eyesX, eyesY, cue.brow ?? 0, 0.11, cue.part ?? 0, 0.07)
    b[15]
      .makeTranslation(wrist.x - wristBind[0], wrist.y - wristBind[1], wrist.z - wristBind[2])
      .premultiply(held)
    b[25].copy(b[15])
    const armStart = reachRoot.clone().applyMatrix4(b[2])
    const armEnd = wrist.clone().applyMatrix4(held)
    raised.set(b, reach.id, armStart, raised.bend(armStart, armEnd, raisedPole), armEnd)
    b[18].makeTranslation(support.x - low.x, support.y - low.y, support.z - low.z)
    b[26].copy(b[18])
    const far = balanceRoot.clone().applyMatrix4(b[2])
    planted.set(b, balance.id, far, planted.bend(far, support, otherPole), support)
    actor.fixation = fixation
  }
  a.update = pose
  supportedPose(w, a, () => {})
  const follow = () => {
    grape.model.matrix.copy(held).multiply(fruitRest)
    grape.model.matrixWorldNeedsUpdate = true
  }
  ;(w.afterHands ??= []).push(follow)
  pose(a, 0)
  follow()
  return a
}
