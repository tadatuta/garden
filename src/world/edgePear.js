import { shoulderTurn } from './shoulderTurn.js'
import { casting } from './cast.js'
import { nativePalm } from './nativeHand.js'
import { BufferAttribute, MathUtils, Matrix4, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { digit } from './extremities.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { portrait } from './portrait.js'
import { portraitBody, portraitRig, replacePortrait } from './portraitBody.js'
import { assign, pivot, pulse } from './rig.js'
import { rings, sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xdfd0aa
const period = 16.78
const breathAt = 7.86
const rest = new Matrix4()
const vec = (x, y, z) => new Vector3(x, y, z)

// Heights, centres and two radii from the rounded underside to the gathered neck.
const contour = [
  [0, -0.343, 0.367, 0.0001, 0.0001],
  [0.035, -0.354, 0.368, 0.074, 0.047],
  [0.1, -0.355, 0.366, 0.137, 0.093],
  [0.21, -0.356, 0.359, 0.174, 0.128],
  [0.36, -0.363, 0.347, 0.181, 0.141],
  [0.51, -0.378, 0.331, 0.161, 0.13],
  [0.66, -0.395, 0.313, 0.122, 0.104],
  [0.8, -0.42, 0.296, 0.081, 0.068],
  [0.91, -0.442, 0.282, 0.049, 0.04],
  [0.97, -0.464, 0.271, 0.027, 0.022],
  [1, -0.472, 0.269, 0.004, 0.003],
]

function shell(t, a, lift = 0) {
  t = clamp(t)
  const i = Math.min(contour.length - 2, contour.findIndex(([h]) => h >= t && h > 0) - 1)
  const left = contour[i],
    right = contour[i + 1]
  const before = contour[Math.max(0, i - 1)],
    after = contour[Math.min(contour.length - 1, i + 2)]
  const span = right[0] - left[0]
  const d = (t - left[0]) / span
  const q = d * d * (3 - 2 * d)
  const at = (j) =>
    left[j] +
    (right[j] - left[j]) * q +
    ((right[j] - before[j]) * (d - 2 * d * d + d ** 3) * span) / (right[0] - before[0]) +
    ((after[j] - left[j]) * (d ** 3 - d * d) * span) / (after[0] - left[0])
  const fold = 1 + (0.013 + 0.026 * t ** 3) * Math.sin(a * 5 - t * 9) + 0.014 * Math.cos(a * 3 + t * 8)
  // Bring the underside over the supporting palm, keeping the neck in the raised hand.
  const bend = 0.065 * (1 - MathUtils.smoothstep(t, 0.11, 0.83))
  return vec(
    at(1) + bend + (at(3) * fold + lift) * Math.sin(a),
    1.013 + 0.606 * t + bend,
    at(2) + (at(4) * fold + lift) * Math.cos(a)
  )
}

function flower(m, t, a, size, angle, tint, lobes = 3) {
  const radial = shell(t, a).distanceTo(shell(t, a + 0.004)) / 0.004
  const upright = shell(t, a).distanceTo(shell(t + 0.004, a)) / 0.004
  const on = (x, y, lift) => shell(t + y / upright, a + x / radial, lift)
  const dark = color(0x123341)
  const blue = color(tint).multiplyScalar(0.84)
  const pale = color(0x83a5a0)
  for (let i = 0; i < lobes; i++) {
    const aim = angle + (TAU * i) / lobes + 0.13 * Math.sin(i * 2.1 + a)
    const s = Math.sin(aim),
      c = Math.cos(aim)
    const len = size * (0.82 + 0.21 * Math.sin(2.1 * i + t * 23))
    const rows = m.world.cpu ? 6 : 10
    const sides = m.world.cpu ? 10 : 16
    rings(
      m,
      rows,
      sides,
      (row, theta) => {
        const k = row / (rows - 1)
        const r = 0.46 * len * k
        const width = 1 + 0.09 * Math.cos(3 * theta + i)
        const lateral = r * width * Math.sin(theta)
        const forward = len * 0.59 + r * width * Math.cos(theta)
        return on(
          s * forward + c * lateral,
          c * forward - s * lateral,
          0.0025 + 0.0019 * (1 - k)
        ).toArray()
      },
      (_, _y, _z, index) =>
        blue
          .clone()
          .lerp(dark, 0.19 + 0.24 * Math.cos(((index % sides) * TAU) / sides + aim * 0.4))
          .lerp(pale, 0.084 * (1 + Math.sin(index * 9.05)))
    )
  }
  const eye = on(0, 0, 0.0042)
  m.oval(eye.toArray(), [size * 0.231, size * 0.26, size * 0.137], 0x143337, [0, a, 0], 11)
  if (Math.sin(a * 5 + t * 12) > -0.25) {
    const shine = on(-size * 0.043, -size * 0.25, 0.0047)
    m.oval(shine.toArray(), [size * 0.071, size * 0.094, size * 0.052], 0xb7c6ad, [0, a, 0], 9)
  }
}

function fruit(w, a) {
  const m = new Model(w, a.u, a.v, 'Грушевидный плод с синим узором')
  const rows = w.cpu ? 37 : 63
  const ochre = color(0xd4a648)
  const yellow = color(0xf4cf69)
  const rouge = color(0xa14b34)
  const shade = color(0x8a512e)
  rings(
    m,
    rows,
    w.cpu ? 44 : 76,
    (row, angle) => {
      const t = (1 - Math.cos((Math.PI * row) / (rows - 1))) * 0.5
      return shell(t, angle).toArray()
    },
    (x, y, z) => {
      const t = (y - 1.013) / 0.606
      const edge = clamp((x + 0.439) * 4.9 + (0.31 - z) * 1.42)
      const glint = Math.exp(
        -(((x + 0.435) / 0.092) ** 2 + ((y - 1.306) / 0.229) ** 2 + ((z - 0.471) / 0.099) ** 2)
      )
      const mottling =
        0.055 * Math.sin(x * 83 - y * 125) * Math.cos(z * 148 + y * 27) +
        0.022 * Math.sin(y * 216 - x * 141 + z * 113)
      return ochre
        .clone()
        .lerp(rouge, edge * 0.86)
        .lerp(shade, clamp(0.35 - t * 0.5 - (z - 0.33) * 0.85))
        .lerp(yellow, 0.47 * glint)
        .multiplyScalar(1 + mottling)
    }
  )
  // Continue the closely spaced blue stains across the hidden skin.
  const marks = [
    [0.11, -0.38, 0.024, 1.03, 0x22536a],
    [0.18, 0.75, 0.038, -0.8, 0x285e76],
    [0.21, -1.05, 0.03, -0.4, 0x346981],
    [0.27, -0.29, 0.044, -0.62, 0x3a758e],
    [0.31, 0.41, 0.019, 0.4, 0x235a70],
    [0.34, 1.35, 0.024, 0.2, 0x214e62],
    [0.41, -1.24, 0.035, 0.35, 0x184651],
    [0.46, -0.66, 0.046, 0.07, 0x477e99],
    [0.49, 0.2, 0.045, -0.04, 0x3c7691],
    [0.51, 1.35, 0.024, -0.11, 0x204e64],
    [0.58, 0.83, 0.035, 0.38, 0x25556b],
    [0.6, -1.18, 0.027, -0.31, 0x1c4b62],
    [0.65, -0.42, 0.032, 0.1, 0x356b83],
    [0.68, 0.32, 0.028, 0.45, 0x1c4b63],
    [0.7, 1.11, 0.022, -0.08, 0x22516a],
    [0.79, -0.97, 0.022, -0.24, 0x2b5f78],
    [0.81, -0.28, 0.019, 0.59, 0x285774],
    [0.84, 0.57, 0.019, -0.19, 0x1c4d64],
    [0.19, 2.27, 0.027, 0.04, 0x2c5b70],
    [0.32, -2.65, 0.036, -0.26, 0x295a74],
    [0.43, 2.09, 0.029, 0.78, 0x34677e],
    [0.46, -1.91, 0.036, -0.39, 0x2b5b6c],
    [0.56, 2.81, 0.037, 0.19, 0x31657d],
    [0.64, -2.49, 0.024, -0.28, 0x2f6479],
    [0.73, 1.96, 0.026, 0.93, 0x1d4d64],
    [0.78, 2.67, 0.021, -0.4, 0x285c77],
  ]
  for (const [i, mark] of marks.entries()) flower(m, ...mark, i % 7 === 4 ? 2 : i % 9 === 5 ? 4 : 3)

  for (const [i, [start, end, offset, drift]] of [
    [0.18, 0.49, -0.94, 0.61],
    [0.29, 0.64, 0.71, -0.53],
    [0.35, 0.59, 1.34, -0.27],
    [0.46, 0.81, -0.51, 0.46],
    [0.12, 0.35, 0.43, 0.31],
    [0.42, 0.72, 2.48, 0.34],
    [0.21, 0.46, -2.23, 0.47],
    [0.6, 0.81, -1.55, 0.68],
  ].entries()) {
    const points = Array.from({ length: 13 }, (_, j) => {
      const t = j / 12
      return shell(
        start + (end - start) * t,
        offset + drift * t + 0.12 * Math.sin(t * 11 + i) + 0.033 * Math.cos(t * 33),
        0.0009
      ).toArray()
    })
    m.curl(points, [0.0003, 0.00083, 0.00118, 0.00075, 0.0003], 0x9f6140, w.cpu ? 12 : 23, 6)
  }

  const crimson = color(0x8e3b24),
    foldLight = color(0xc8754c),
    foldDark = color(0x592c1f)
  const neck = (s, angle) => {
    const tip = 0.165 + 0.103 * (0.5 + 0.5 * Math.cos(3 * angle + 0.35)) ** 2
    const t = 1 - tip * s
    const ripple = Math.sin(s * Math.PI * 0.92) * (0.002 + 0.009 * (1 + Math.cos(angle * 6 + 1.2 * s)))
    return shell(t, angle + 0.14 * s, 0.003 + ripple)
  }
  rings(
    m,
    w.cpu ? 16 : 28,
    w.cpu ? 28 : 42,
    (i, a) => neck(1 - i / (w.cpu ? 15 : 27), a).toArray(),
    (x, y, z) =>
      crimson
        .clone()
        .lerp(foldLight, clamp(0.24 + 4.2 * (z - 0.29) + 0.24 * Math.sin(x * 98 + z * 123)))
        .lerp(foldDark, clamp(0.23 + 0.2 * Math.cos(x * 175 - z * 106) - 2 * (y - 1.52)))
  )
  m.curl(
    [
      [-0.472, 1.607, 0.269],
      [-0.487, 1.648, 0.269],
      [-0.506, 1.684, 0.265],
      [-0.538, 1.713, 0.259],
      [-0.579, 1.725, 0.244],
      [-0.614, 1.712, 0.226],
    ],
    [0.014, 0.013, 0.012, 0.013, 0.012, 0.0035],
    0x8e452b,
    w.cpu ? 20 : 28,
    10
  )
  m.curl(
    [
      [-0.58, 1.725, 0.245],
      [-0.553, 1.731, 0.239],
      [-0.52, 1.751, 0.231],
      [-0.499, 1.779, 0.231],
      [-0.502, 1.807, 0.235],
      [-0.519, 1.827, 0.242],
    ],
    [0.009, 0.006, 0.0044, 0.0021, 0.00065],
    0x69432a,
    w.cpu ? 16 : 27,
    7
  )
  for (const [root, end, away, length] of [
    [-0.76, -1.27, 0.056, 0.63],
    [-0.34, -0.52, 0.015, 0.72],
    [0.25, 0.31, 0.012, 0.62],
    [0.88, 1.16, 0.018, 0.57],
    [1.31, 1.94, 0.025, 0.62],
  ]) {
    const sections = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12
      const angle = root + (end - root) * t
      const p = shell(0.96 - length * t, angle, 0.011 + away * Math.sin(t * Math.PI * 0.78))
      p.x += Math.min(0, end + 0.8) * 0.12 * t * t
      return p.toArray()
    })
    m.curl(sections, [0.0027, 0.0027, 0.00245, 0.00205, 0.00085], 0xd8c78c, w.cpu ? 14 : 24, 7)
  }
  for (const g of m.shapes)
    g.setAttribute('art', new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3))
  const load = m.mesh(w.paints[1])
  load.name = m.name
  load.matrixAutoUpdate = false
  return load
}

function frame(at, direction, inward) {
  const along = vec(...direction).normalize()
  const palm = vec(...inward)
  palm.addScaledVector(along, -along.dot(palm)).normalize()
  return new Matrix4().makeBasis(vec().crossVectors(along, palm), along, palm).setPosition(...at)
}

function hold(m, arm, wristPose, digits, normal) {
  const start = m.shapes.length
  const wrist = frame(
    arm.wrist,
    vec(...arm.wrist)
      .sub(vec(...arm.elbow))
      .toArray(),
    normal
  )
  const light = color(skin)
  const warmth = color(0xbb9079)
  sweep(
    m,
    [
      [0, -0.016, 0, 0.021, 0.016],
      [0, 0, 0.001, 0.023, 0.019],
      [0.001, 0.025, 0.001, 0.029, 0.021],
      [0, 0.049, 0.003, 0.035, 0.019],
      [0, 0.071, 0.005, 0.036, 0.015],
      [0, 0.085, 0.008, 0.029, 0.01],
      [0, 0.091, 0.008, 0.018, 0.004],
    ],
    (x, y, z) => light.clone().lerp(warmth, clamp(0.14 + z * 8.3 + 0.17 * Math.cos(x * 55))),
    18,
    [0, 0, -1]
  )
  nativePalm(m.shapes[start], casting(m), 18, arm.d)
  for (const [i, [p, q, r, s]] of digits.entries()) {
    digit(
      m,
      (t) =>
        p.map((x, j) => {
          const u = 1 - t
          return x * u ** 3 + 3 * q[j] * u * u * t + 3 * r[j] * u * t * t + s[j] * t ** 3
        }),
      [0.011, 0.0107, 0.0102, 0.0089, 0.0145][i],
      skin,
      i === 4 ? [0.9, 0, -0.3] : [0, 0, -1],
      0.86,
      1,
      i === 4 ? 0 : i + 1
    )
  }
  for (const g of m.shapes.slice(start)) g.applyMatrix4(wrist)
  assign(m, start, arm.id + 2)
  arm.knuckle = vec(0, 0.076, 0.003).applyMatrix4(wrist).toArray()
  return wristPose.multiply(wrist.invert())
}

// Fair the two shoulder openings in the carrying pose, then transfer the
// adjusted surface back into bind space so the joined skin can still flex.
function roundShoulders(o) {
  const limit = 0.215
  const {
    geometry: {
      attributes: { position, joints },
      index,
    },
    actor: { b, body },
  } = o
  const slots = [1, 2, 13, 16]
  const blend = new Matrix4(),
    p = vec()
  const shoulder = body.arms.map((arm) => vec(...arm.shoulder).applyMatrix4(b[2]))
  const nodes = new Map()
  for (let i = 0; i < position.count; i++) {
    const first = joints.getX(i),
      second = joints.getY(i)
    if (!slots.includes(first) || second === 3 || Math.abs(position.getX(i)) < 0.052) continue
    const weight = joints.getZ(i) / 255
    for (let j = 0; j < 16; j++)
      blend.elements[j] = MathUtils.lerp(b[first].elements[j], b[second].elements[j], weight)
    p.fromBufferAttribute(position, i).applyMatrix4(blend)
    const distance = p.distanceTo(shoulder[position.getX(i) >= 0 ? 1 : 0])
    if (distance >= limit || Math.abs(blend.determinant()) < 0.25) continue
    nodes.set(i, {
      p: p.clone(),
      next: vec(),
      inverse: blend.clone().invert(),
      links: new Set(),
      gain: 0.73 * (1 - MathUtils.smoothstep(distance, limit * 0.57, limit)),
    })
  }
  for (let i = 0; i < index.count; i += 3) {
    const triangle = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    for (const from of triangle) {
      const node = nodes.get(from)
      if (!node) continue
      for (const to of triangle) if (to !== from && nodes.has(to)) node.links.add(nodes.get(to).p)
    }
  }
  for (let pass = 0; pass < 45; pass++) {
    for (const { p, next, links, gain } of nodes.values()) {
      next.set(0, 0, 0)
      for (const q of links) next.add(q)
      if (links.size >= 3) next.divideScalar(links.size).lerp(p, 1 - gain)
      else next.copy(p)
    }
    for (const { p, next } of nodes.values()) p.copy(next)
  }
  for (const [i, { p, inverse }] of nodes) position.setXYZ(i, ...p.applyMatrix4(inverse))
  const original = o.geometry.attributes.normal.clone()
  o.geometry.computeVertexNormals()
  const { normal } = o.geometry.attributes
  for (const i of nodes.keys()) original.setXYZ(i, normal.getX(i), normal.getY(i), normal.getZ(i))
  o.geometry.setAttribute('normal', original)
}

export function edgePear(w, o) {
  const a = o.actor
  const { b } = a
  const source = portraitRig(w, a, 5, false, 'open')
  const body = {
    ...source.actor.body,
    arms: source.actor.body.arms.map((arm) => ({ ...arm })),
  }
  const [upper, lower] = body.arms
  const turnShoulder = shoulderTurn(lower)
  // Keep the continuous shoulders and wrist transitions of the standing mesh.
  source.geometry = portraitBody(source.geometry, lower)
  const { origin } = body.face
  const m = new Model(w, a.u, a.v, 'У края сада · фигура с грушевидным плодом')
  portrait(m, origin, 5, [0, 0, 0], {
    skin,
    size: 0.126,
    wig: 0x847752,
    length: 0.61,
    sitter: true,
  })
  const face = m.faces[0]
  Object.assign(face, {
    voice: ['sigh', 5.15, 0.052, period, 0.97],
    breathAt,
    breathPeriod: period,
  })

  const top = hold(
    m,
    upper,
    frame([-0.5671, 1.526, 0.22576], [0.15, 0.98, 0.04], [1, 0, 0.22]),
    [
      [
        [-0.027, 0.079, 0.004],
        [-0.031, 0.104, 0.024],
        [-0.018, 0.134, 0.053],
        [0.006, 0.129, 0.06],
      ],
      [
        [-0.01, 0.084, 0.004],
        [-0.009, 0.11, 0.019],
        [0.004, 0.127, 0.051],
        [0.022, 0.117, 0.063],
      ],
      [
        [0.01, 0.084, 0.005],
        [0.017, 0.102, 0.018],
        [0.024, 0.115, 0.048],
        [0.023, 0.102, 0.057],
      ],
      [
        [0.029, 0.078, 0.005],
        [0.037, 0.093, 0.021],
        [0.041, 0.105, 0.04],
        [0.031, 0.099, 0.053],
      ],
      [
        [0.018, 0.03, 0.001],
        [0.046, 0.05, 0.026],
        [0.042, 0.075, 0.057],
        [0.021, 0.091, 0.062],
      ],
    ],
    [1, 0, 0.19]
  )
  const bottom = hold(
    m,
    lower,
    frame([-0.17, 1.048, 0.314], [-1, -0.01, 0.27], [0, 1, 0.04]),
    [
      [
        [-0.025, 0.074, 0.006],
        [-0.026, 0.105, 0.007],
        [-0.027, 0.133, 0.02],
        [-0.02, 0.147, 0.035],
      ],
      [
        [-0.008, 0.079, 0.008],
        [-0.01, 0.112, 0.009],
        [-0.013, 0.14, 0.022],
        [-0.009, 0.154, 0.033],
      ],
      [
        [0.01, 0.079, 0.008],
        [0.012, 0.11, 0.009],
        [0.01, 0.137, 0.021],
        [0.009, 0.149, 0.031],
      ],
      [
        [0.027, 0.074, 0.008],
        [0.034, 0.1, 0.008],
        [0.031, 0.121, 0.022],
        [0.026, 0.134, 0.033],
      ],
      [
        [0.015, 0.026, 0.005],
        [0.046, 0.05, 0.017],
        [0.047, 0.073, 0.031],
        [0.033, 0.092, 0.046],
      ],
    ],
    [-1, 0, 0.15]
  )
  replacePortrait(w, o, m, body, { reference: source, arm: upper, skin, margin: 0.36 })
  a.pose = 'stand'
  const load = fruit(w, a)
  o.add(load)
  o.position.set(-31.56, 0, 41.07)
  o.rotation.set(0, 0.105, 0)
  o.scale.setScalar(2.48)

  const floor = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const { position, joints } = o.geometry.attributes
  const soles = [[], []]
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    if (joint === 21 || joint === 24) soles[(joint - 21) / 3].push(i)
  }
  const point = vec()
  const feet = [new Matrix4(), new Matrix4()]
  const stance = [
    [-0.136, 0.132, 0.018, -0.68, -0.014],
    [0.103, -0.13, 0.018, -0.21, 0.01],
  ]
  function fitGround() {
    const { x, z } = o.position
    o.position.y = floor(x, z) + 0.052
    o.updateWorldMatrix(true, false)
    for (const [i, { ankle }] of body.legs.entries()) {
      const [x, z, pitch, yaw, roll] = stance[i]
      const foot = pivot(feet[i], rest, ankle, pitch, yaw, roll, x - ankle[0], 0, z - ankle[2])
      let gap = Infinity
      for (const j of soles[i]) {
        point.fromBufferAttribute(position, j).applyMatrix4(foot).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, point.y - floor(point.x, point.z))
      }
      foot.elements[13] += (0.004 - gap) / o.scale.y
    }
    const block = w.blocks?.[a.collider]
    if (block) {
      block[0] = x
      block[1] = z
    }
  }
  a.fitGround = fitGround
  fitGround()

  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.124, origin[2] - 0.028]
  const suspension = [-0.501, 1.665, 0.27]
  const loadPose = new Matrix4()
  const upperBack = top.clone().invert()
  const look = vec()
  const inverse = new Matrix4()
  a.focusTarget = (out = vec()) => out.set(-30.41, o.position.y + 4.1, 43.17)
  function pose(actor, t, eye) {
    const phase = ((t % period) + period) % period
    const lift = pulse(phase, 2.13, 3.61, 4.27, 5.83)
    const balance = pulse(phase, 10.49, 11.92, 13.1, 14.23)
    const inhale = pulse(phase, 6.37, 7.57, 7.71, 8.34)
    const exhale = pulse(phase, breathAt - 0.29, 8.02, 8.4, 9.09)
    const breath = 0.29 * Math.sin((2 * phase * TAU) / period) + 0.33 * inhale - 0.23 * exhale
    b[31].elements[7] = breath
    pivot(
      b[1],
      rest,
      pelvis,
      -0.011 + 0.008 * balance,
      -0.052,
      0.026 + 0.013 * balance,
      -0.017,
      -0.013,
      0.006
    )
    for (const [i, { thigh, hip, knee, ankle, d }] of body.legs.entries()) {
      b[thigh + 2].copy(feet[i])
      plant(b, thigh, hip, knee, ankle, b[1], feet[i], [d * 0.11, 0, 1])
    }
    pivot(
      b[2],
      b[1],
      pelvis,
      -0.021 + 0.016 * lift,
      -0.58 + 0.02 * balance,
      0.015 + 0.022 * lift,
      0,
      0.0038 * breath
    )

    const notice = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const eyes = pulse(notice, 0.03, 0.16, 1.27, 1.92)
    const turn = pulse(notice, 0.19, 0.58, 1.32, 2.04)
    inverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    actor.focusTarget(look).applyMatrix4(inverse).sub(point.fromArray(origin))
    const aimYaw = Math.atan2(look.x, look.z)
    const aimPitch = -Math.atan2(look.y, Math.hypot(look.x, look.z))
    let glanceYaw = 0
    let glancePitch = 0
    if (eyes || turn) {
      look.copy(eye).applyMatrix4(inverse).sub(point.fromArray(origin))
      glanceYaw = clamp(Math.atan2(look.x, look.z) - aimYaw, -0.98, 0.43)
      glancePitch = clamp(-Math.atan2(look.y, Math.hypot(look.x, look.z)) - aimPitch, -0.39, 0.68)
    }
    const yaw = 1.075 - 0.079 * lift + 0.63 * turn * glanceYaw
    const pitch = 0.018 + 0.066 * lift + 0.023 * exhale + 0.77 * turn * glancePitch
    pivot(b[3], b[2], neck, pitch, yaw, -0.08 - 0.025 * balance + 0.06 * turn)
    const blink = (at) => pulse(phase, at, at + 0.077, at + 0.123, at + 0.25)
    expression(
      b,
      face,
      Math.max(blink(0.92), blink(4.99), blink(7.95), blink(12.09), blink(15.23)),
      clamp(1.61 * (aimYaw - yaw + eyes * glanceYaw) - 0.27 * lift, -1, 1),
      clamp(-1.62 * (aimPitch - pitch + eyes * glancePitch) - 0.27 * lift, -1, 1),
      0.1 + 0.36 * lift + 0.19 * eyes,
      0.04 + 0.14 * balance - 0.06 * exhale,
      0.13 + 0.45 * exhale,
      0.08 + 0.09 * lift,
      0.15 * lift
    )
    actor.fixation = (0.63 - 0.12 * lift) * (1 - eyes)

    pivot(
      loadPose,
      rest,
      suspension,
      -0.047 * lift,
      0.025 * balance,
      0.062 * lift + 0.025 * balance,
      -0.011 * lift + 0.008 * balance,
      0.031 * lift + 0.007 * inhale,
      0.015 * lift + 0.012 * balance
    )
    for (const [arm, grip, pole] of [
      [upper, top, [-0.81, -0.61, -0.24]],
      [lower, bottom, [0.39, -0.26, 0.882]],
    ]) {
      const wrist = b[arm.id + 2]
      wrist.multiplyMatrices(loadPose, grip)
      plant(b, arm.id, arm.shoulder, arm.elbow, arm.wrist, b[2], wrist, pole)
      b[arm.finger].copy(wrist)
    }
    // Let the humerus rotate as the load shifts, with the elbow and
    // the hand still anchored to the lower contour of the pear.
    b[lower.id].multiply(turnShoulder(-0.094 * balance))
  }
  a.update = pose
  pose(a, 0)
  roundShoulders(o)
  supportedPose(w, a, () => {})
  // Read the finished grasp after clearance and after the supporting pose is restored.
  const follow = () => {
    load.matrix.multiplyMatrices(b[upper.id + 2], upperBack)
    load.matrixWorldNeedsUpdate = true
  }
  ;(w.afterHands ??= []).push(follow)
  follow()
  return o
}
