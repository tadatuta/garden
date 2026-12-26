import { BufferAttribute } from 'three'
import { clamp, color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind, pivot } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

function temples(m, slot) {
  // Small turned locks over the ears. Each loop comes back under
  // the preceding lock, with one fine strand escaping at the temple.
  for (const d of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const path = Array.from({ length: 25 }, (_, i) => {
        const t = i / 24
        const turn = 5.48 * t + 0.29 * d
        const angle = 1.01 + 0.39 * j - 0.28 * Math.sin(turn)
        const arc = 1.04 + 0.13 * j - 0.28 * Math.cos(turn) + 0.16 * t
        const lift = 0.122 * Math.sin(Math.PI * t) - 0.054
        return [
          d * (0.744 + lift) * Math.sin(arc) * Math.sin(angle),
          0.14 + (0.965 + lift) * Math.cos(arc),
          (0.867 + lift) * Math.sin(arc) * Math.cos(angle) - 0.057,
        ]
      })
      const lock = m.curl(
        path,
        [0.012, 0.084, 0.071, 0.052, 0.008],
        [0x976236, 0xb78243, 0x89552b][j],
        32,
        8
      )
      bind(lock, slot, 2)
      const strand = path.map(([x, y, z], i) => [
        x + d * 0.047,
        y - 0.084 * Math.sin((Math.PI * i) / 24),
        z + 0.027,
      ])
      bind(m.curl(strand, [0.002, 0.017, 0.009, 0.001], 0xe2ad61, 31, 5), slot, 2)
    }
  }
  // The sitter shares the ride mesh. Place the freckles on her cheek
  // in its bind frame so they travel through the same malar deformation.
  for (const [x, y, z, r] of [
    [-0.31, -0.24, 0.603, 0.013],
    [-0.35, -0.2, 0.583, 0.009],
    [-0.421, -0.194, 0.513, 0.016],
    [-0.4, -0.264, 0.511, 0.009],
    [0.291, -0.225, 0.624, 0.012],
    [0.352, -0.187, 0.59, 0.014],
    [0.408, -0.217, 0.528, 0.01],
  ])
    m.oval([x, y, z], [r, r, 0.004], 0xb9764e, [0.29, 1.94 * x, 0], 8)
}

// Turn each fruit's blossom end outwards. The last three rings sink
// into a five-pointed, dried calyx cut into the scarlet skin.
function berry(m, x, y, z, r, angle, tilt, red) {
  const s = Math.sin(angle),
    c = Math.cos(angle)
  const rise = Math.sin(tilt),
    reach = Math.cos(tilt)
  const shade = color(0x691522),
    skin = color(red),
    gleam = color(0xffdc8f)
  const sides = 20
  rings(
    m,
    15,
    sides,
    (j, t) => {
      const arc = (Math.PI * j) / 12
      const star = Math.cos(5 * t)
      const width = j < 12 ? Math.sin(arc) : j === 12 ? 0.152 + 0.077 * star : j === 13 ? 0.06 : 0
      const h = j < 12 ? -Math.cos(arc) : [0.966, 0.918, 0.904][j - 12]
      const u = width * Math.sin(t),
        v = width * Math.cos(t)
      const depth = reach * h + rise * v
      return [x + r * (c * u + s * depth), y + r * (rise * h - reach * v), z + r * (c * depth - s * u)]
    },
    (px, py, pz, i) => {
      const j = Math.floor(i / sides)
      if (j >= 12) return color(j === 12 ? 0x6b331a : 0x351d1a)
      const u = (px - x) / r,
        v = (py - y) / r,
        w = (pz - z) / r
      const warm = clamp(0.64 + 0.45 * v - 0.19 * u + 0.09 * w)
      const flash = (u + 0.43) ** 2 + (v - 0.64) ** 2 + (w - 0.637) ** 2
      return shade
        .clone()
        .lerp(skin, warm)
        .lerp(gleam, 0.93 * Math.exp(-22 * flash))
    }
  )
}

function frond(m, fork, side, length) {
  // Opposite pairs of folded leaflets, then one on the end of the rib.
  const point = (t, w = 0, lift = 0) => [
    fork[0] + side * length * t + 0.24 * w,
    fork[1] + length * t * (0.88 - t) + 0.52 * w + lift,
    fork[2] - side * t * 0.53 + w,
  ]
  m.curl([fork, point(0.22), point(0.51), point(0.79)], [0.036, 0.023, 0.019, 0.009], 0x9d8135, 20, 6)
  const olive = [0xd1bc64, 0x879635, 0x707829, 0x536029, 0x2f4121, 0x3b522b, 0x505f25, 0x839241].map(
    color
  )
  for (let j = 0; j < 4; j++) {
    for (const d of j === 3 ? [0] : [-1, 1]) {
      const leaf = [0.002, 0.079, 0.12, 0.103, 0.072, 0.001].map((r, k) => {
        const t = k / 5
        const bend = Math.sin(Math.PI * t)
        const along = 0.207 + 0.187 * j + (d ? 0.262 : 0.364) * t
        const span = d * (0.61 - 0.063 * j) * t
        return [...point(along, span, 0.17 * bend), r, 0.031 * bend]
      })
      sweep(m, leaf, (x, y, z, i) => olive[i % 8], 8, [0, 1, -0.51])
    }
  }
}

function rowan(m) {
  // The broad low tier rests on the hair. Stagger the higher tiers
  // and let the weight of the fruit pull down one side over the ear.
  const scarlet = [0xd1431e, 0xab2117, 0xe75423, 0xc72c16, 0xe3381b]
  const fork = [0.067, 2.89, -0.132]
  for (const [count, radius, height, offset, rise] of [
    [7, 0.973, 1.01, 0.21, -0.39],
    [6, 0.788, 1.691, -0.14, -0.08],
    [3, 0.46, 2.298, 0.28, 0.29],
  ]) {
    for (let i = 0; i < count; i++) {
      const a = offset + (TAU * i) / count
      const x = radius * Math.sin(a),
        z = radius * Math.cos(a) - 0.057
      const y = height + 0.17 * z - 0.096 * x + 0.056 * Math.sin(i * 4.1)
      const r = 0.434 + 0.021 * Math.cos(7.3 * i + count)
      if (count === 3)
        m.curl([fork, [x * 0.74, 2.754, z * 0.67], [x, y, z]], [0.039, 0.025, 0.044], 0x805225, 11, 6)
      berry(m, x, y, z, r, a, rise + 0.23 * Math.cos(4 * i), scarlet[(count + i) % scarlet.length])
    }
  }
  m.oval([0, 1.454, -0.057], [0.514, 0.429, 0.507], 0x881b15, [], 14)
  const twig = [-0.19, 3.367, -0.24]
  m.curl(
    [fork, [0.051, 3.115, -0.16], twig, [-0.47, 3.495, -0.349], [-0.74, 3.431, -0.443]],
    [0.084, 0.062, 0.048, 0.031, 0.021],
    0x735226,
    29,
    8
  )
  frond(m, fork, -1, 1.83)
  frond(m, twig, 1, 1.54)
}

export function mallow(w, a) {
  a.o.name = 'Всадница с гроздью рябины'
  const { b } = a
  // A long narrow face, low brows, a prominent bridge, a broad mouth
  // drawn up a little on one side and loose russet hair.
  b[27].elements.splice(0, 8, 0.54, -0.34, 0.43, 0.56, 0.25, 0.18, -0.21, 0.39)
  b[30].fromArray([
    -0.48, 0.11, 0.81, 0.39, -0.28, 0.84, 0.63, 0.61, 0.46, -0.18, -0.72, -0.58, -0.32, 0.79, -0.44,
    -0.24,
  ])
  b[31].elements.splice(0, 7, 0.38, 0.41, -0.62, 0.34, -0.56, -0.69, 0.71)
  const [period, call] = a.mount.beast.voiceCue
  a.character = {
    name: a.o.name,
    cue: [period, call + 2.68],
    voice: 'laugh',
    rate: 0.94,
    look: -1.19,
    pitch: -0.69,
    brace: 0.57,
    clutch: 0.47,
    breath: 3.81,
  }
  // Lift one hand towards her cheek at the boar's last grunt.
  // Let the other shoulder yield to the stride.
  a.carry = (d, wrist, target) => {
    const [x, y, z] = wrist
    const { glance, braced, lip } = a.character
    const lift = 0.44 * glance + 0.81 * braced + 0.128 * lip
    if (d < 0) {
      pivot(
        target,
        b[2],
        wrist,
        -0.24 - 1.31 * lift,
        -0.43 + 0.61 * lift,
        0.31 * lift,
        -0.246 - 0.032 * lift - x,
        0.351 + 0.312 * lift - y,
        0.435 - 0.062 * lift - z
      )
    } else {
      pivot(
        target,
        b[1],
        wrist,
        0.59,
        0.39,
        -0.12,
        0.251 - x,
        0.312 - 0.031 * lift - y,
        0.437 - 0.031 * lift - z
      )
    }
  }
  const m = new Model(w, a.u, a.v, 'Алая рябина')
  const { slot } = a.body.face
  temples(m, slot)
  rowan(m)
  assign(m, 0, slot)
  const crown = m.mesh(w.flesh)
  const g = crown.geometry.applyMatrix4(b[28])
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  crown.name = m.name
  crown.onBeforeRender = a.o.onBeforeRender
  a.o.add(crown)
}
