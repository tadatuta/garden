import { MathUtils } from 'three'
import { color, mix } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind, blink, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep, surfaceSampler } from '../sculpt.js'
import { animateModel } from '../wildlife.js'

const ease = MathUtils.smoothstep
const soot = color(0x17140e),
  umber = color(0x514132)
const sides = [-1, 1]
const period = 28.6,
  cue = 19.58
const eye = 0.215
function coat(x, y, z, i) {
  const light = ease(y, 0.045, 0.34) * ease(x, -0.21, 0.02) * (1 - 0.65 * ease(x, 0.12, 0.4))
  return soot.clone().lerp(umber, 0.042 + 0.14 * random(i, 13) + 0.74 * light)
}

// Vertical sections carry the unbroken silhouette from the low chin through
// the narrow nape and over the arched back to the rump.
function profile(m) {
  const rows = [
    [-0.399, 0.116, 0.116, 0],
    [-0.392, 0.082, 0.169, 0.036],
    [-0.375, 0.069, 0.213, 0.056],
    [-0.352, 0.078, 0.245, 0.072],
    [-0.314, 0.085, 0.293, 0.089],
    [-0.282, 0.09, 0.306, 0.094],
    [-0.236, 0.106, 0.303, 0.087],
    [-0.194, 0.128, 0.296, 0.078],
    [-0.169, 0.119, 0.294, 0.088],
    [-0.145, 0.104, 0.331, 0.102],
    [-0.105, 0.09, 0.375, 0.114],
    [-0.058, 0.062, 0.411, 0.133],
    [-0.01, 0.053, 0.453, 0.141],
    [0.04, 0.049, 0.482, 0.146],
    [0.086, 0.045, 0.494, 0.15],
    [0.14, 0.043, 0.492, 0.153],
    [0.198, 0.042, 0.479, 0.155],
    [0.249, 0.039, 0.456, 0.152],
    [0.298, 0.034, 0.421, 0.136],
    [0.337, 0.039, 0.369, 0.116],
    [0.378, 0.052, 0.312, 0.09],
    [0.402, 0.073, 0.254, 0.063],
    [0.414, 0.113, 0.195, 0.035],
    [0.418, 0.153, 0.153, 0],
  ]
  const g = rings(
    m,
    rows.length,
    m.world.cpu ? 16 : 32,
    (i, t) => {
      const [x, lo, hi, w] = rows[i]
      return [x, mix(lo, hi, 0.5 + 0.5 * Math.cos(t)), w * Math.sin(t)]
    },
    coat
  )
  bind(g, 1, 2, (x) => ease(-x, 0.12, 0.22))
  // Wisps follow the slight downward sweep of the fur over the shoulders.
  const side = surfaceSampler(g, 0.29, 0.48)
  for (const d of sides) {
    const start = m.shapes.length
    for (let i = 0; i < 11; i++) {
      const x = -0.068 + 0.015 * i,
        y = 0.324 + 0.016 * (i % 4) + 0.058 * ease(x, -0.08, 0.028)
      sweep(
        m,
        [0, 0.24, 0.61, 1].map((t) => {
          const u = x + 0.091 * t,
            v = y + 0.015 * Math.sin(Math.PI * t) - 0.013 * t
          return [u, v, d * side(u, v, 0.04), 0.0001 + 0.0027 * Math.sin(Math.PI * t)]
        }),
        i % 3 === 1 ? 0x655541 : 0x392d23,
        5
      )
    }
    assign(m, start, 1)
  }
}

// The nearer ear leans back, leaving a sliver of sky between the tips.
function ear(m, d) {
  const near = d > 0
  const rows = near
    ? [
        [-0.289, 0.272, 0.021],
        [-0.275, 0.316, 0.031],
        [-0.248, 0.361, 0.041],
        [-0.202, 0.437, 0.047],
        [-0.151, 0.517, 0.045],
        [-0.097, 0.593, 0.026],
        [-0.064, 0.648, 0],
      ]
    : [
        [-0.322, 0.268, 0.017],
        [-0.323, 0.315, 0.023],
        [-0.318, 0.405, 0.028],
        [-0.301, 0.491, 0.033],
        [-0.273, 0.571, 0.035],
        [-0.232, 0.657, 0.024],
        [-0.19, 0.73, 0],
      ]
  const g = rings(
    m,
    rows.length,
    m.world.cpu ? 12 : 20,
    (j, t) => {
      const [x, y, r] = rows[j],
        u = Math.sin(t),
        v = Math.cos(t)
      const hollow = 0.49 * v - 0.52 * Math.max(0, v) ** 5
      return [x + r * u, y, d * (0.036 + 0.104 * (y - 0.27)) + r * (hollow + 0.19 * u)]
    },
    (x, y, z, i) => {
      const u = (i % (m.world.cpu ? 12 : 20)) / (m.world.cpu ? 12 : 20)
      return color(
        u < 0.15 || u > 0.85 ? 0x392b1d : u < 0.24 || u > 0.76 ? 0x483825 : 0x1d170f
      ).multiplyScalar(0.74 + 0.32 * random(i))
    }
  )
  bind(g, 2, near ? 4 : 3, (_, y) => ease(y, 0.27, 0.339))
}

function face(m) {
  const start = m.shapes.length
  for (const d of sides) {
    const rot = [-0.29 * d, -0.28 * d, 0]
    m.oval([-0.302, eye, 0.087 * d], [0.023, 0.019, 0.009], 0x3a2e1f, rot, 14)
    const first = m.shapes.length
    m.oval([-0.303, eye, 0.092 * d], [0.017, 0.015, 0.009], 0x0c0906, rot, 14)
    m.oval([-0.308, eye + 0.005, 0.1 * d], [0.0035, 0.0031, 0.002], 0xe2d6ab, rot, 8)
    assign(m, first, 5)
    m.oval([-0.368, 0.119, 0.031 * d], [0.034, 0.034, 0.032], 0x211b13, [], 13)
    m.curl(
      [
        [-0.399, 0.109, d * 0.007],
        [-0.39, 0.098, d * 0.028],
        [-0.364, 0.102, d * 0.059],
      ],
      [0.001, 0.002, 0.0001],
      0x110c08,
      7,
      5
    )
  }
  assign(m, start, 2)
  const nose = m.shapes.length
  m.oval([-0.393, 0.128, 0], [0.01, 0.009, 0.015], 0x100d0a, [], 11)
  for (const d of sides) {
    for (let i = -2; i <= 2; i++) {
      m.curl(
        [
          [-0.38, 0.123 + i * 0.004, d * 0.05],
          [-0.371, 0.124 + i * 0.009, d * 0.097],
          [-0.345 + i * 0.014, 0.121 + i * 0.019, d * (0.179 - 0.009 * i * i)],
        ],
        [0.0012, 0.00076, 0.00008],
        i % 2 ? 0x6d614a : 0x3f3426,
        7,
        5
      )
    }
  }
  assign(m, nose, 6)
}

function legs(m, d) {
  const shoulder = sweep(
    m,
    [
      [-0.039, 0.373, d * 0.068, 0.01],
      [-0.064, 0.303, d * 0.083, 0.068, 0.056],
      [-0.071, 0.236, d * 0.088, 0.064, 0.059],
      [-0.043, 0.161, d * 0.091, 0.056, 0.042],
      [-0.027, 0.092, d * 0.093, 0.045, 0.038],
      [-0.028, 0.031, d * 0.092, 0.039, 0.031],
      [-0.025, 0.01, d * 0.092, 0.013],
    ],
    coat,
    m.world.cpu ? 12 : 20
  )
  const thigh = m.oval(
    [0.185, 0.179, d * 0.103],
    [0.156, 0.121, 0.077],
    (x, y, z, i) => soot.clone().lerp(umber, 0.32 + 0.54 * ease(y, 0.075, 0.23) + 0.12 * random(i)),
    [0, 0, -0.66],
    24
  )
  sweep(
    m,
    [
      [0.154, 0.151, d * 0.101, 0.013],
      [0.185, 0.126, d * 0.105, 0.058],
      [0.216, 0.095, d * 0.116, 0.054],
      [0.287, 0.038, d * 0.12, 0.031],
      [0.301, 0.023, d * 0.12, 0.008],
    ],
    coat,
    12
  )
  // Three pale strokes turn around the forward edge of the folded hind leg.
  for (const g of [shoulder, thigh]) {
    const back = g === thigh
    const sample = surfaceSampler(d > 0 ? g : g.clone().scale(1, 1, -1), 0.171, 0.36)
    const start = m.shapes.length
    for (let j = 0; j < 3; j++) {
      const x = back ? 0.059 + 0.011 * j : -0.098 + 0.012 * j
      const y = back ? 0.236 - 0.025 * j : 0.253 + 0.006 * j
      sweep(
        m,
        [0, 0.21, 0.47, 0.77, 1].map((t) => {
          const u = x + t * (back ? 0.084 - 0.01 * j : 0.022)
          const v = y + (back ? 0.042 * t + 0.007 * Math.sin(t * Math.PI) : 0.084 * t)
          return [
            u,
            v,
            d * (sample(u, v, 0) + 0.0012),
            0.0002 + Math.sin(t * Math.PI) * (0.007 - 0.0013 * j),
            0.0018,
          ]
        }),
        back ? 0xd4c6a4 : 0x998c74,
        7
      )
    }
    for (const part of [g, ...m.shapes.slice(start)]) bind(part, 0, 1, (_, y) => ease(y, 0.044, 0.234))
  }
  for (const hind of [false, true]) {
    const z = d * (hind ? 0.117 : 0.092)
    const x = hind ? 0.165 : -0.071
    const r = hind ? 0.142 : 0.081
    m.oval([x, 0.026, z], [r, 0.026, 0.037], coat, [], 16)
    for (let k = -1; k <= 1; k++) {
      m.oval(
        [x - r + 0.01 + 0.007 * k * k, 0.016, z + 0.021 * k],
        [0.026, 0.016, 0.014],
        0x2c2318,
        [],
        10
      )
    }
  }
}

function pose({ b, id, phase }, t) {
  const u = t % period
  const breath = Math.sin(t * 3.28 + phase)
  const listen = pulse(u, 18.37, 18.91, 19.56, 20.6) + pulse(u, 4.02, 4.69, 5.87, 6.92)
  const huff = pulse(u, cue - 0.07, cue + 0.04, cue + 0.11, cue + 0.47)
  const sniff = Math.sin(25 * t + phase) * (pulse((t + phase) % 6, 1.2, 1.6, 2.64, 3.51) + huff)
  pivot(b[1], b[0], [0.223, 0.119, 0], 0, 0, -0.009 * breath, 0, 0.002 * breath)
  pivot(
    b[2],
    b[1],
    [-0.176, 0.22, 0],
    0.029 * listen,
    0.089 * listen,
    0.026 * drift(t, id, 3, 2.6) - 0.087 * listen + 0.043 * huff
  )
  for (const d of sides) {
    const flick = pulse((t + phase) % (6.3 + d * 0.7), 1.83, 1.93, 1.99, 2.35)
    pivot(
      b[d > 0 ? 4 : 3],
      b[2],
      [d > 0 ? -0.275 : -0.323, 0.3, d * 0.04],
      d * 0.081 * flick,
      0.21 * listen * d,
      0.084 * listen - 0.099 * flick + 0.022 * drift(t, id, 9 + d, 1.93)
    )
  }
  const shut = 0.945 * blink(t, id)
  b[5]
    .makeScale(1, 1 - shut, 1)
    .setPosition(0, eye * shut, 0)
    .premultiply(b[2])
  pivot(b[6], b[2], [-0.379, 0.128, 0], 0, 0, 0.034 * sniff, 0, 0.0033 * sniff)
  pivot(b[7], b[1], [0.364, 0.09, 0], 0, 0.068 * breath, 0.102 * huff)
}

export function inkHare(w) {
  const m = new Model(w, 1140, 373, 'Тёмный заяц на синей рыбе')
  profile(m)
  face(m)
  for (const d of sides) {
    legs(m, d)
    ear(m, d)
  }
  const tail = sweep(
    m,
    [
      [0.341, 0.116, 0, 0.001],
      [0.378, 0.074, 0, 0.044, 0.043],
      [0.39, 0.056, 0, 0.036],
      [0.409, 0.039, 0, 0.021],
      [0.427, 0.042, 0, 0.0001],
    ],
    0x372b1f,
    12
  )
  bind(tail, 7)
  animateModel(m, pose, {
    additional: true,
    trackMount: true,
    beast: {
      kind: 'rabbit',
      reach: 0,
      eye: 0,
      voice: ['huff', 7, 0.068, period, 1.45],
      voiceCue: [period, cue],
      voiceJoint: 6,
      voicePoint: [-0.393, 0.128, 0],
    },
  })
  const o = m.place(1, 0, 0, 0)
  o.position.set(0, 0, 0)
  return o
}
