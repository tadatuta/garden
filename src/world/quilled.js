import { cueSpeed } from './events.js'
import * as T from 'three'
import { color, clamp } from '../paint.js'
import { assign, bind, pivot, pulse, random } from './rig.js'
import { blend, rings, surfaceSampler, sweep } from './sculpt.js'
import { alert } from './wildlife.js'

const sides = [-1, 1]
const soft = T.MathUtils.smoothstep
const soot = color(0x171619)
const ash = color(0x9b9c88)

// Spine height, half-depth of the belly and half-width at each station.
// The roots of the black and white spines use these same sections.
const sections = [
  [-0.72, 0.383, 0.002, 0.002],
  [-0.684, 0.389, 0.119, 0.121],
  [-0.626, 0.398, 0.185, 0.197],
  [-0.541, 0.401, 0.241, 0.254],
  [-0.436, 0.406, 0.277, 0.301],
  [-0.306, 0.412, 0.301, 0.325],
  [-0.163, 0.417, 0.319, 0.333],
  [0.015, 0.422, 0.329, 0.328],
  [0.137, 0.42, 0.328, 0.322],
  [0.238, 0.415, 0.317, 0.311],
  [0.328, 0.399, 0.295, 0.282],
  [0.402, 0.382, 0.265, 0.242],
  [0.474, 0.359, 0.24, 0.221],
  [0.548, 0.334, 0.218, 0.211],
  [0.613, 0.312, 0.185, 0.196],
  [0.651, 0.288, 0.157, 0.181],
  [0.69, 0.269, 0.133, 0.155],
  [0.748, 0.248, 0.105, 0.121],
  [0.803, 0.229, 0.079, 0.097],
  [0.852, 0.222, 0.054, 0.072],
  [0.873, 0.221, 0.003, 0.003],
]
function coat(x, y, z, i) {
  const chin = soft(x, 0.43, 0.63) * (1 - soft(y, 0.14, 0.205))
  const flank =
    pulse(x, -0.61, -0.375, -0.24, 0.17) *
    pulse(y, 0.095, 0.185, 0.227, 0.399) *
    soft(Math.abs(z), 0.12, 0.25)
  const silver = 0.06 + 0.15 * random(i, 44) + 0.091 * Math.sin(43 * y + 19 * x + 8 * z)
  return soot.clone().lerp(ash, clamp(silver + 0.72 * flank + 0.13 * chin))
}
function skin(g) {
  bind(g, 7, 1, (x) => soft(x, 0.23, 0.417))
}

function pelt(m) {
  const body = rings(
    m,
    sections.length,
    m.world.cpu ? 20 : 36,
    (i, a) => {
      const [x, y, h, w] = sections[i]
      return [x, y - Math.sin(a) * h, Math.cos(a) * w]
    },
    coat
  )
  skin(body)
  const side = surfaceSampler(body, 0.13, 0.53)
  // Pale guard hairs on the shoulder converge at the elbow.
  for (const d of sides) {
    for (let i = 0; i < 9; i++) {
      const u = i / 8
      const strand = []
      for (let k = 0; k <= 7; k++) {
        const t = k / 7
        const x = 0.215 + 0.053 * u - (0.437 - 0.306 * u) * t * t
        const y = 0.163 + (0.096 + 0.231 * u) * t
        strand.push([x, y, d * (side(x, y, 0.29) + 0.006)])
      }
      skin(m.curl(strand, [0.001, 0.006, 0.003, 0.001], i % 3 ? 0x7b7e71 : 0xb0b09b, 10, 4))
    }
    for (let j = 0; j < 3; j++) {
      const strand = []
      for (let k = 0; k <= 7; k++) {
        const t = k / 7
        const x = 0.681 + 0.029 * j - 0.129 * t
        const y = 0.381 - 0.036 * j + 0.113 * t * t
        strand.push([x, y, d * (side(x, y, 0.19) + 0.003)])
      }
      skin(m.curl(strand, [0.001, 0.005, 0.002, 0.0006], j === 1 ? 0x989683 : 0x68685d, 10, 4))
    }
  }
  // Fold each lock along its length so the flank catches grazing light.
  const p = [],
    indices = []
  const { position, normal } = body.attributes
  const n = new T.Vector3(),
    root = n.clone(),
    axis = n.clone(),
    across = n.clone(),
    q = n.clone()
  for (let i = 0; i < body.index.count; i += 3) {
    const u = random(i, 4),
      v = (1 - u) * random(i, 5)
    root.setScalar(0)
    n.setScalar(0)
    for (let j = 0; j < 3; j++) {
      const k = body.index.getX(i + j),
        weight = [u, v, 1 - u - v][j]
      root.addScaledVector(q.fromBufferAttribute(position, k), weight)
      n.addScaledVector(q.fromBufferAttribute(normal, k), weight)
    }
    if (root.y < 0.135 || root.x > 0.706 || root.x < -0.68 || (root.x > 0.56 && root.y < 0.38)) continue
    n.normalize()
    const len = (0.045 + 0.086 * random(i, 1)) * (1 - 0.58 * soft(root.x, 0.15, 0.56))
    axis
      .set(-1, 0.12 + 0.62 * random(i, 2), 0)
      .projectOnPlane(n)
      .normalize()
    across.crossVectors(n, axis).multiplyScalar(0.009)
    const j = p.length / 3
    for (const d of sides)
      p.push(...q.copy(root).addScaledVector(n, -0.004).addScaledVector(across, d).toArray())
    p.push(
      ...q
        .copy(root)
        .addScaledVector(axis, len * 0.31)
        .addScaledVector(n, 0.01)
        .toArray()
    )
    p.push(...q.copy(root).addScaledVector(axis, len).addScaledVector(n, 0.018).toArray())
    indices.push(j, j + 2, j + 1, j, j + 3, j + 2, j + 2, j + 3, j + 1)
  }
  const hair = new T.BufferGeometry()
  hair.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  hair.setIndex(indices)
  hair.computeVertexNormals()
  skin(m.ink(hair, (x, y, z, i) => coat(x, y, z, i).multiplyScalar(i % 4 === 3 ? 1.49 : 0.97)))
}

function paws(m) {
  for (const d of sides)
    for (const hind of [false, true]) {
      const x = hind ? -0.492 + 0.032 * d : 0.304 - 0.036 * d
      const z = (hind ? 0.221 : 0.19) * d
      const leg = sweep(
        m,
        [
          [x, 0.054, z, 0.031],
          [x - 0.018, 0.094, z, 0.049, 0.046],
          [x - (hind ? 0.078 : 0.038), 0.156, z, 0.063, 0.055],
          [x + (hind ? 0.032 : -0.068), 0.238, 0.968 * z, 0.103, 0.084],
          [x + (hind ? 0.088 : -0.036), 0.333, 0.95 * z, 0.157, 0.122],
          [x + (hind ? 0.108 : 0), 0.431, 0.86 * z, 0.148, 0.115],
          [x + (hind ? 0.119 : 0.012), 0.528, 0.63 * z, 0.052],
        ],
        coat,
        m.world.cpu ? 9 : 15
      )
      bind(leg, 0, 7, (_, h) => soft(h, 0.148, 0.35))
      m.oval([x + 0.017, 0.046, z], [0.082, 0.046, 0.066], 0x45443c, [], 13)
      const count = hind ? 5 : 4
      for (let i = 0; i < count; i++) {
        const k = i - (count - 1) / 2
        const u = x + 0.085 - 0.011 * k * k,
          w = z + k * 0.031
        m.oval([u, 0.03, w], [0.048, 0.03, 0.018], 0x696555, [0, -k * 0.107], 9)
        m.curl(
          [
            [u + 0.018, 0.042, w],
            [u + 0.062, 0.035, w + 0.008 * k],
            [u + 0.096, 0.006, w + 0.016 * k],
          ],
          [0.014, 0.009, 0.0008],
          0xbab091,
          6,
          5
        )
      }
    }
}

function muzzle(m) {
  const start = m.shapes.length
  m.oval([0.756, 0.179, 0], [0.091, 0.037, 0.088], 0x292827, [0, 0, 0.053], 15)
  for (const d of sides) {
    bind(m.oval([0.645, 0.335, 0.176 * d], [0.04, 0.033, 0.021], 0x674e31, [0, 0.43 * d], 14), 6)
    m.curl(
      [
        [0.581, 0.373, 0.201 * d],
        [0.635, 0.379, 0.174 * d],
        [0.687, 0.346, 0.139 * d],
      ],
      [0.004, 0.012, 0.002],
      0x5e5c51,
      8,
      6
    )
    const ear = m.shapes.length
    m.oval([0.49, 0.444, 0.205 * d], [0.059, 0.063, 0.032], 0x3d3a33, [0.22 * d, 0.39 * d, 0.26], 15)
    m.oval([0.495, 0.445, 0.223 * d], [0.046, 0.044, 0.019], 0x272421, [0.22 * d, 0.39 * d, 0.26], 12)
    m.curl(
      [
        [0.457, 0.418, 0.226 * d],
        [0.448, 0.474, 0.239 * d],
        [0.482, 0.496, 0.239 * d],
        [0.532, 0.476, 0.223 * d],
      ],
      [0.004, 0.012, 0.008, 0.002],
      0x625f50,
      10,
      6
    )
    assign(m, ear, d < 0 ? 13 : 14)
    const cheek = m.shapes.length
    m.oval([0.769, 0.217, 0.065 * d], [0.069, 0.058, 0.062], coat, [0, 0.42 * d], 14)
    for (let k = -2; k <= 2; k++) {
      m.curl(
        [
          [0.775 + 0.009 * k, 0.219 + 0.012 * k, 0.115 * d],
          [0.794 + 0.014 * k, 0.226 + 0.019 * k, 0.187 * d],
          [0.736 + 0.036 * k, 0.223 + 0.033 * k, (0.277 + 0.047 * random(k, 8)) * d],
        ],
        [0.0021, 0.0013, 0.0002],
        k % 2 ? 0xa69575 : 0x837b6b,
        7,
        4
      )
    }
    assign(m, cheek, d < 0 ? 15 : 16)
  }
  const nose = m.shapes.length
  m.oval([0.849, 0.226, 0], [0.055, 0.046, 0.073], 0x1a1717, [], 15)
  for (const d of sides)
    m.oval([0.891, 0.231, d * 0.037], [0.009, 0.009, 0.017], 0x0c0908, [d * 0.29, d * 0.48], 10)
  assign(m, nose, 17)
  assign(m, start, 1)
}

// A band has two dark edges. The width of the white mark falls away
// towards the hooked black point, just as in the painted fan.
function quill(m, from, to, bow, radius, marks, pearl, base, tip) {
  const steps = [0, 0.1],
    pattern = [0, 0]
  for (const t of marks) {
    const w = 0.013 - 0.006 * t
    steps.push(t - w - 0.008, t - w, t + w, t + w + 0.008)
    pattern.push(0, 1, 1, 0)
  }
  if (!marks.length) {
    steps.push(0.293, 0.478)
    pattern.push(0, 0)
  }
  if (marks.length < 3) {
    steps.push(0.67, 0.812)
    pattern.push(0, 0)
  }
  steps.push(0.95, 1)
  pattern.push(0, 0)
  const sections = steps.map((t, i) => {
    const p = blend(from, to, t)
    p[0] += bow[0] * t * (1 - t)
    p[1] += bow[1] * t * (1 - t)
    return [...p, radius * (1 - 0.98 * t * t) * (1 + 0.09 * pattern[i])]
  })
  const count = m.world.cpu ? 4 : 5
  const g = sweep(
    m,
    sections,
    (_x, _y, _z, i) => {
      if (pattern[Math.floor(i / count)]) return pearl
      return i % count === 0 ? color(0x494746) : soot
    },
    count
  )
  bind(g, base, tip, (_x, _y, _z, i) =>
    soft(steps[Math.floor(i / count)], 0.02, tip === 11 ? 0.41 : 0.67)
  )
}

function spines(m) {
  const low = m.world.cpu
  // Graded ranks from the ridge down towards both flanks.
  const rows = low ? 3 : 4
  for (let j = -rows; j <= rows; j++) {
    const s = j / rows
    for (let i = 0; i <= 10; i++) {
      const k = i + 26 * (j + 5)
      const v = (i + 0.28 * random(k, 3)) / 10.28
      const at = 0.234 - 0.685 * v
      const next = sections.findIndex(([x]) => x >= at)
      const a0 = sections[next - 1],
        a1 = sections[next]
      const [x, y, h, w] = blend(a0, a1, (at - a0[0]) / (a1[0] - a0[0]))
      const a = 1.39 * s + 0.065 * (random(k, 5) - 0.5)
      const length = 1 - 0.47 * s * s - 0.12 * random(k, 1)
      const root = [x, y + (h - 0.013) * Math.cos(a), (w - 0.013) * Math.sin(a)]
      const end = [
        x - (0.19 + 0.48 * v) * length,
        root[1] + (0.84 + 0.205 * Math.sin(4.38 * v) - 0.34 * v) * length,
        root[2] + 0.291 * Math.sin(a),
      ]
      const pale = 0.64 * random(k, 9) + 0.36
      const marks =
        j === 0 || (Math.abs(s) > 0.72 && i % 3 === 0)
          ? []
          : [0.26, 0.398, 0.54, 0.667, 0.793, 0.888].map(
              (t, band) => t + 0.027 * (random(k, 16 + band) - 0.5)
            )
      quill(
        m,
        root,
        end,
        [0.13 + 0.22 * v, 0.29],
        (0.012 + 0.005 * random(k, 4)) * (1 - 0.27 * s * s),
        marks,
        color(0xfff8dd).multiplyScalar(pale),
        7,
        j === 0 ? 8 : j < 0 ? 9 : 10
      )
    }
  }
  // Long dark bristles curve forwards above the forehead.
  for (let j = -2; j <= 2; j++)
    for (let i = 0; i < 6; i++) {
      const k = 13 * j + i,
        v = i / 5,
        z = j * 0.047,
        forward = Math.pow(v, 1.55)
      quill(
        m,
        [0.386 + 0.217 * v, 0.551 - 0.095 * v - 1.28 * z * z, z],
        [0.354 + 0.77 * forward, 1.35 - 0.23 * v - 0.13 * random(k, 4) - 0.036 * j * j, z * 2.12],
        [-0.04 - 0.48 * forward, 0.11 + 0.16 * forward],
        0.014 - 0.005 * v,
        [],
        soot,
        1,
        11
      )
    }
  // The short tail carries a second, more horizontal spray.
  bind(m.oval([-0.696, 0.379, 0], [0.132, 0.094, 0.103], coat, [], 13), 7, 12, (x) =>
    soft(-x, 0.64, 0.793)
  )
  for (let j = -1; j <= 1; j++)
    for (let i = 0; i < 5; i++) {
      const v = i / 4,
        k = j * 7 + i
      const tip = [
        -1.145 - 0.392 * Math.sin(0.5 + 2.63 * v) + 0.043 * random(k, 9),
        0.4 + 0.861 * v - 0.023 * j * j + 0.038 * random(k, 13),
        j * 0.151,
      ]
      quill(
        m,
        [-0.716, 0.303 + 0.149 * v, j * 0.046],
        tip,
        [-0.321 + 0.136 * v, -0.39 * v],
        0.012 + 0.002 * random(k, 5),
        j % 2 ? [0.228, 0.385, 0.541] : [],
        color(0xc7baa0),
        7,
        12
      )
    }
}

export function quilled(m) {
  m.shapes = m.shapes.filter((g) => g.attributes.joints?.getX(0) === 6)
  pelt(m)
  paws(m)
  muzzle(m)
  spines(m)
  const period = 14,
    at = 1.19,
    pitch = 1.24
  const turn = new T.Matrix4()
  return {
    voice: ['brush', 7.6, 0.182, period, pitch, 'silk'],
    voiceCue: [period, at],
    update(a, t, eye) {
      const { b, id } = a
      const cycle = Math.floor(t / period)
      const s = ((t % period) - at) * pitch * cueSpeed(id, cycle)
      // Two taps and a long scrape in brush. The silk take dies out after the second tap.
      const silk = cycle % 3 === 1
      const rattle = (u) =>
        silk
          ? pulse(u, 0.041, 0.252, 0.286, 0.43) + 0.58 * pulse(u, 0.448, 0.557, 0.586, 0.683)
          : 0.58 * pulse(u, 0.125, 0.211, 0.24, 0.346) +
            0.86 * pulse(u, 0.34, 0.44, 0.482, 0.616) +
            pulse(u, 0.8, 1.09, 1.193, 1.481)
      const flare = rattle(s),
        shake = rattle(s - 0.057)
      const sniff = pulse(t % period, 6.14, 6.93, 8.55, 9.61)
      const breath = Math.sin(t * 3.84 + 0.41 * Math.sin(1.39 * t))
      const twitch =
        (0.21 + 0.69 * sniff + 0.26 * flare) *
        (0.5 + 0.5 * Math.sin(18.53 * t + 1.8 * Math.sin(2.25 * t)))
      const look = eye ? alert(a, t, eye) : 0
      const yaw = Math.atan2(-b[1].elements[2], b[1].elements[0])
      pivot(
        turn,
        b[0],
        [0.356, 0.341, 0],
        0,
        0.56 * look - Math.abs(look) * yaw,
        0.026 * flare,
        0.012 * sniff,
        0.006 * breath + 0.01 * twitch
      )
      for (const j of [1, 6]) b[j].premultiply(turn)
      b[7]
        .makeScale(1 + 0.005 * breath, 1 + 0.017 * breath, 1 + 0.023 * breath)
        .setPosition(0, -0.002 * breath, 0)
      pivot(b[8], b[7], [0, 0.664, 0], 0.024 * shake * Math.sin(s * 39), 0, -0.092 * flare)
      // The crest bends at its roots as the head turns under it.
      pivot(b[11], b[7], [0.483, 0.508, 0], 0, 0.37 * yaw, 0.042 * rattle(s + 0.047) - 0.026 * breath)
      pivot(
        b[12],
        b[7],
        [-0.68, 0.388, 0],
        0,
        0.089 * shake * Math.sin(42 * s),
        -0.091 * shake - 0.019 * breath
      )
      for (const d of sides) {
        const flick = pulse((t + 0.19 * d) % 4.23, 0.72, 0.81, 0.88, 1.13)
        pivot(b[d < 0 ? 9 : 10], b[8], [0, 0.527, 0.14 * d], d * 0.093 * shake, 0, 0.014 * breath)
        pivot(
          b[d < 0 ? 13 : 14],
          b[1],
          [0.496, 0.41, d * 0.187],
          d * 0.18 * flick,
          d * 0.167 * flick,
          0.047 * flare
        )
        pivot(
          b[d < 0 ? 15 : 16],
          b[1],
          [0.772, 0.223, d * 0.071],
          d * 0.079 * twitch,
          d * 0.132 * twitch,
          0,
          0,
          0.003 * twitch
        )
      }
      b[17].makeTranslation(0.006 * twitch, 0.009 * twitch, 0).premultiply(b[1])
    },
  }
}
