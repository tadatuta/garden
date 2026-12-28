import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, mix } from '../../paint.js'
import { assign, bind, blink, drift, pivot, pulse, random } from '../rig.js'
import { join, rings, surfaceSampler, sweep } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const sides = [-1, 1]
const chalk = color(0xfff8df),
  pearl = color(0xe5e1c9),
  fawn = color(0xb89b78),
  copper = color(0xc47b56),
  sepia = color(0x594432),
  slate = color(0x424d50),
  silver = color(0xbac8bc),
  soot = color(0x1a1c1b)
const reach = 1.093,
  eye = 2.424

function plumage(x, y, z) {
  const streak = Math.sin(58 * x + 9 * y + 2 * Math.sin(17 * z)) * Math.cos(34 * y + 11 * z)
  const bib = ease(x + 0.014 * streak, 0.69, 1.035) * ease(y, 0.862, 1.314)
  const keel = bell(z / 0.117) * ease(x, 1.03, 1.26)
  const throat = ease(y + 0.024 * streak, 1.875, 2.217)
  return pearl
    .clone()
    .lerp(fawn, 0.4 + 0.21 * Math.sin(13 * x - 5 * y) * Math.cos(11 * z))
    .lerp(copper, bib * (1 - 0.63 * keel))
    .lerp(chalk, 0.73 * keel)
    .lerp(chalk, 0.824 * throat)
    .multiplyScalar(1 + 0.056 * streak)
}

// The rufous keel swells forward below an almost vertical, white throat.
// Keep all the horse's back and the blend weights down through the knees.
function trunk(g) {
  const { position: p, color: c } = g.attributes
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const neck = ease(x, 0.45, 0.74) * ease(y, 1.536, 2.018)
    const keel = ease(x, 0.78, 1.14) * bell((y - 1.523) / 0.326)
    x += neck * (0.411 * (0.976 - x) - 0.047) + 0.114 * keel
    y += 0.184 * neck * ease(y, 1.681, 2.237)
    z *= 1 - 0.235 * neck
    // Carry the slope from the withers into the nape behind the two streamers.
    y -= 0.077 * ease(x, 0.382, 0.452) * bell((x - 0.468) / 0.089) * ease(y, 1.714, 1.931)
    const front = x > 0.27
    const ankle = 1 - ease(y, 0.108, 0.659)
    if (front && y < 0.785) {
      // A slim tarsus with a stroke of light all the way down its face.
      const pull = 0.447 * (1 - ease(y, 0.324, 0.76))
      const mid = 0.62 + Math.sign(z) * 0.124 * (1 - y / 1.29) + 0.085 * bell(y / 0.155)
      x = mix(x, mid, pull)
      z = mix(z, Math.sign(z) * 0.235 * (1.12 - (0.17 * y) / 1.29), pull)
    }
    p.setXYZ(i, x, y, z)
    const dye = plumage(x, y, z)
    const belly = bell((y - 0.901) / 0.209) * bell(x / 0.665)
    const hip = bell((x + 0.815 - 0.37 * (y - 1.256)) / 0.167) * bell((y - 1.284) / 0.307)
    const shade = bell((x + 0.49) / 0.146) * bell((y - 1.185) / 0.225)
    const stocking = 1 - ease(y, 0.176, front ? 1.02 : 0.848)
    dye
      .lerp(chalk, 0.73 * belly + 0.38 * hip)
      .lerp(sepia, 0.36 * shade)
      .lerp(front ? slate : sepia, stocking)
      .lerp(silver, front ? ankle * 0.64 * bell((Math.abs(z) - 0.262) / 0.021) : 0)
    // The black remiges continue under the leg of the rider as pigment.
    const u = (x - 0.388) / 0.562,
      v = (y - 1.42 + 0.098 * u) / 0.318
    const mantle = (1 - ease(u * u + v * v, 0.463, 1.238)) * ease(Math.abs(z), 0.172, 0.28)
    const shine = bell((y - 1.676 + 0.22 * x) / 0.086)
    const quill = Math.cos(112 * y + 26 * x + 13 * x * x)
    const wing = soot
      .clone()
      .lerp(sepia, ease(x, 0.44, 0.91))
      .lerp(silver, 0.45 * shine)
    dye.lerp(wing.multiplyScalar(1 + 0.12 * quill), mantle)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  join(g, [reach - 0.152, eye - 0.169, 0], [0.245, 0.302, 0.274])
}

// Each vane curves around the ribs. The narrow upper edge catches the
// cool reflection, the overlapping lower edge falls into warm shadow.
function wing(m, flank, d) {
  const n = m.world.cpu ? 6 : 10
  const feather = (x, y, x1, y1, w, bow, layer, light) => {
    const path = (t, s, h) => {
      const u = mix(x, x1, t)
      const v = mix(y, y1, t) + bow * 4 * t * (1 - t) + s
      return [
        u,
        v,
        d * (flank(u, v, 0.315) + h * ease(u, 0.38, 0.553) - 0.005 * (1 - ease(u, 0.42, 0.51))),
      ]
    }
    const base = soot.clone().lerp(sepia, ease(x, 0.63, 0.99))
    const g = rings(
      m,
      n + 1,
      8,
      (i, a) => {
        const t = i / n
        const r = Math.sin(Math.PI * t) ** 0.58
        return path(t, w * r * Math.sin(a), r * (layer + 0.012 * d * Math.cos(a)) - 0.008)
      },
      (x, y, z, i) => {
        const t = Math.floor(i / 8) / n
        const edge = Math.sin((Math.PI * i) / 4)
        const gloss = bell((t - 0.62) / 0.24)
        return base
          .clone()
          .lerp(slate, 0.37 * t)
          .lerp(silver, light * gloss * (0.52 + 0.38 * edge))
          .multiplyScalar(0.87 + 0.15 * edge + 0.11 * Math.cos(73 * x - 114 * y))
      }
    )
    const slot = d < 0 ? 24 : 25
    bind(g, 1, slot, (x) => ease(x, 0.388, 0.77))
    const shaft = Array.from({ length: 7 }, (_, i) => {
      const t = i / 6
      return path(t, 0, (layer + 0.012) * Math.sin(Math.PI * t) ** 0.58 - 0.008)
    })
    bind(
      m.curl(
        shaft,
        [0.001, 0.004, 0.003, 0.0003],
        () => base.clone().lerp(silver, light * 0.68 + 0.18),
        9,
        4
      ),
      1,
      slot,
      (x) => ease(x, 0.388, 0.77)
    )
  }
  for (let j = 0; j < 10; j++) {
    const t = j / 9
    feather(
      0.796 + 0.079 * Math.sin(Math.PI * t),
      1.21 + 0.253 * t,
      0.406 + 0.023 * Math.cos(3.8 * j),
      1.167 + 0.511 * t,
      0.05,
      -0.049 + 0.062 * t,
      0.023,
      0.09 + 0.831 * t ** 3
    )
  }
  for (let j = 0; j < 8; j++) {
    const t = j / 7
    feather(
      0.884 + 0.074 * Math.sin(Math.PI * t),
      1.259 + 0.19 * t,
      0.61 + 0.069 * Math.cos(3 * j),
      1.183 + 0.36 * t,
      0.049,
      -0.035 + 0.07 * t,
      0.037,
      0.132 + 0.187 * t
    )
  }
}

// The last pale flight of long feathers lies against the front legs,
// ending halfway down the dark shank. Carry it through the knee flexion.
function shank(m, { i, d }) {
  for (let j = 0; j < 19; j++) {
    const angle = -1.64 + j * 0.205
    const a = Math.sin(angle),
      b = Math.cos(angle)
    const tip = 0.463 + 0.074 * Math.sin(j * 3.923) + 0.041 * a
    const path = [
      [0.592 + 0.133 * a, 1.088, d * (0.216 + 0.124 * b)],
      [0.597 + 0.038 * d + 0.15 * a, 0.942 + 0.023 * Math.sin(j * 5.1), d * (0.234 + 0.124 * b)],
      [0.606 + 0.046 * d + 0.112 * a, 0.814, d * (0.234 + 0.106 * b)],
      [0.628 + 0.058 * d + 0.085 * a, 0.693, d * (0.245 + 0.076 * b)],
      [0.642 + 0.071 * d + 0.06 * a, 0.592, d * (0.246 + 0.056 * b)],
      [0.637 + 0.084 * d + 0.043 * a, tip, d * (0.252 + 0.038 * b)],
    ]
    const plume = m.curl(
      path,
      [0.004, 0.022, 0.021, 0.014, 0.006, 0.0003],
      (x, y) =>
        slate
          .clone()
          .lerp(silver, ease(y, tip, 0.811))
          .lerp(fawn, ease(y, 0.748, 0.986))
          .multiplyScalar(0.889 + 0.166 * Math.sin(13.1 * j)),
      15,
      6
    )
    bind(plume, i, i + 1, (_, y) => ease(-y, -1.047, -0.472))
  }
}

function breast(m, g) {
  const chest = surfaceSampler(g, 1.046, 2.332, 0)
  const flank = surfaceSampler(g, 1.03, 2.334)
  for (const d of sides) {
    wing(m, flank, d)
    // Warm barbs turn down from the throat, then curl under the breast.
    for (let j = 0; j < (m.world.cpu ? 29 : 57); j++) {
      const v = 1.345 + 0.909 * random(j, 21 + d)
      const length = 0.079 + 0.152 * random(j, 27)
      const u = 0.867 + 0.204 * random(j, 14 + d) * (1 - 0.47 * ease(v, 1.64, 2.073))
      const path = Array.from({ length: 6 }, (_, i) => {
        const t = i / 5,
          y = v - length * t
        const x = u + 0.043 * Math.sin(2.6 * t) - 0.056 * t * t + 0.031 * ease(v, 1.412, 1.98)
        return [x, y, d * (flank(x, y, 0.084) + 0.011 * t - 0.006)]
      })
      const pigment = plumage(...path[2]).multiplyScalar(0.883 + 0.211 * random(j, 76))
      const barb = m.curl(path, [0.001, 0.006, 0.007, 0.003, 0.0004], () => pigment, 8, 4)
      bind(barb, 2, 3, (_, y) => ease(y, 1.392, 2.301))
    }
  }
  const count = m.world.cpu ? 61 : 114
  for (let i = 0; i < count; i++) {
    const y = 1.275 + 0.994 * random(i, 91)
    const z = (2 * random(i, 81) - 1) * mix(0.235, 0.117, ease(y, 1.62, 2.26))
    const length = 0.085 + 0.129 * random(i, 58)
    const path = Array.from({ length: 6 }, (_, j) => {
      const t = j / 5,
        v = y - t * length,
        u = z * (1 - 0.173 * t * t)
      const x = chest(u, v, 0.85)
      return [x - 0.012 + 0.028 * t + 0.004 * Math.sin(t * 4), v, u]
    })
    const stroke = plumage(...path[2]).multiplyScalar(0.822 + 0.29 * random(i, 10))
    const plume = m.curl(
      path,
      [0.003, 0.009, 0.011, 0.005, 0.0005],
      (x, y, z) => stroke.clone().lerp(chalk, clamp((path[0][1] - y) / length) ** 3 * 0.63),
      8,
      5
    )
    bind(plume, 2, 3, (_, v) => ease(v, 1.282, 2.28))
  }
}

// Longitudinal stations give the top, underside and half-width of each
// mandible separately. The upper lip turns down past the open lower one.
function section(m, profile, dye, depth = 1) {
  const steps = 3
  return rings(
    m,
    steps * (profile.length - 1) + 1,
    m.world.cpu ? 20 : 32,
    (i, a) => {
      const k = Math.floor(i / steps),
        t = (i % steps) / steps
      const [x, hi, lo, r] = profile[k].map((v, j) => {
        const before = profile[k - 1]?.[j] ?? v,
          next = profile[k + 1]?.[j] ?? v,
          last = profile[k + 2]?.[j] ?? next
        return (
          mix(v, next, t) +
          0.5 * t * (1 - t) * ((1 - t) * (2 * v - before - next) + t * (2 * next - v - last))
        )
      })
      const f = 0.5 - 0.5 * Math.sin(a)
      return [x, mix(lo, hi, f ** depth), r * Math.cos(a)]
    },
    dye
  )
}

function face(m, d, skin) {
  const line = (points, r, c) =>
    m.curl(
      points.map(([x, y, h]) => [x, y, d * (skin(x, y, 0.11) + h)]),
      r,
      c,
      15,
      6
    )
  // The dark umber shadow of the upper lid sits just under a white brow.
  line(
    [
      [-0.153, 0.026, 0],
      [-0.065, 0.05, 0.003],
      [0.007, 0.044, 0.009],
      [0.084, 0.021, 0],
      [0.126, 0.012, 0],
    ],
    [0.002, 0.017, 0.019, 0.011, 0.001],
    0x8d6845
  )
  line(
    [
      [-0.173, 0.031, 0],
      [-0.069, 0.067, 0.006],
      [0.018, 0.061, 0.004],
      [0.098, 0.034, 0],
    ],
    [0.001, 0.014, 0.015, 0.001],
    0xfff6d8
  )
  line(
    [
      [-0.088, -0.004, 0],
      [-0.036, -0.046, 0.01],
      [0.006, -0.049, 0.012],
      [0.074, -0.018, 0.004],
    ],
    [0.001, 0.009, 0.012, 0.001],
    0xe1bf8a
  )
  const socket = m.shapes.length
  const angle = [0, 0.342 * d, -0.096]
  m.oval([-0.008, 0, 0.155 * d], [0.069, 0.044, 0.024], 0x392113, angle, 20)
  m.oval(
    [0, 0, 0.167 * d],
    [0.044, 0.039, 0.025],
    (x, y) => color(0x48200e).lerp(color(0xe8a54b), ease(-y, 0.002, 0.041)),
    angle,
    20
  )
  m.oval([0.008, 0.001, 0.184 * d], [0.029, 0.03, 0.014], 0x110f0b, angle, 18)
  m.oval([0.023, 0.014, 0.193 * d], [0.008, 0.008, 0.005], 0xfffbe7, angle, 10)
  m.oval([-0.005, -0.016, 0.195 * d], [0.004, 0.003, 0.002], 0xce9a5a, [], 8)
  m.curl(
    [
      [-0.081, 0.012, d * 0.165],
      [-0.033, 0.035, d * 0.183],
      [0.017, 0.031, d * 0.179],
      [0.07, 0.001, d * 0.142],
    ],
    [0.001, 0.009, 0.009, 0.002],
    0x301c13,
    15,
    6
  )
  assign(m, socket, d < 0 ? 8 : 9)
  for (let j = 0; j < 11; j++) {
    const y = -0.032 - 0.011 * j + 0.004 * Math.sin(j * 17)
    line(
      [
        [-0.064 + 0.018 * Math.sin(7 * j), y, 0],
        [-0.116, y - 0.007, 0.001],
        [-0.168, y - 0.032, 0.002],
        [-0.199 + 0.012 * Math.sin(j), y - 0.046 - 0.008 * Math.cos(8 * j), 0.001],
      ],
      [0.001, 0.003, 0.002, 0.0002],
      j % 3 ? 0xf2ead4 : 0xb5b3a3
    )
  }

  // Two ivory filaments sweep back from the forehead. The slate nape
  // feathers hanging below them follow the head more slowly at the tips.
  const feeler = m.curl(
    [
      [0.147, 0.004, 0.06 * d],
      [0.076, 0.089, 0.086 * d],
      [-0.113, 0.162 + 0.01 * d, 0.099 * d],
      [-0.294, 0.3 + 0.015 * d, 0.134 * d],
      [-0.369, 0.457 + 0.018 * d, 0.166 * d],
      [-0.424 + 0.023 * d, 0.627 + 0.005 * d, 0.195 * d],
    ],
    [0.013, 0.012, 0.008, 0.006, 0.004, 0.0008],
    (x, y, z) => chalk.clone().lerp(fawn, 0.137 + 0.128 * Math.sin(x * 18 + y * 32)),
    35,
    8
  )
  const slot = d < 0 ? 6 : 7
  bind(feeler, 4, slot, (x) => ease(-x, 0.01, 0.564))
  for (let j = 0; j < 3; j++) {
    const f = j / 2
    const plume = m.curl(
      [
        [-0.11, 0.09, 0.081 * d],
        [-0.181, 0.079, 0.122 * d],
        [-0.249, 0.009, 0.125 * d],
        [-0.292, -0.097, 0.121 * d],
        [-0.369, -0.154 - 0.126 * f, 0.132 * d],
        [-0.454, -0.171 - 0.273 * f, 0.179 * d],
        [-0.55, -0.173 - 0.347 * f, d * 0.211],
      ],
      [0.004, 0.016, 0.018, 0.013, 0.009, 0.005, 0.0004],
      (x, y, z) => slate.clone().lerp(silver, 0.35 + 0.29 * Math.cos(z * 122)),
      26,
      6
    )
    bind(plume, 4, slot, (x) => ease(-x, 0.231, 0.57))
  }
}

function head(m) {
  const start = m.shapes.length
  const skull = section(
    m,
    [
      [-0.285, -0.106, -0.109, 0.001],
      [-0.272, -0.021, -0.197, 0.078],
      [-0.21, 0.084, -0.258, 0.139],
      [-0.126, 0.131, -0.265, 0.17],
      [-0.053, 0.125, -0.198, 0.177],
      [0.012, 0.106, -0.154, 0.166],
      [0.084, 0.069, -0.099, 0.127],
      [0.133, 0.038, -0.077, 0.085],
      [0.167, 0, -0.072, 0.04],
      [0.18, -0.033, -0.035, 0.001],
    ],
    (x, y, z) => {
      const orbit = bell((x + 0.011) / 0.087) * bell(y / 0.042) * ease(Math.abs(z), 0.063, 0.141)
      return chalk
        .clone()
        .lerp(silver, 0.61 * ease(-x, 0.004, 0.29) + 0.09 * Math.sin(93 * y + 26 * x))
        .lerp(sepia, orbit)
        .lerp(pearl, 0.64 * ease(-y, 0.136, 0.219))
    }
  )
  join(skull, [-0.152, -0.169, 0], [0.245, 0.302, 0.274])
  const skin = surfaceSampler(skull, -0.247, 0.141)
  const bill = section(
    m,
    [
      [0.004, -0.028, -0.146, 0.092],
      [0.072, 0.024, -0.101, 0.119],
      [0.133, 0.021, -0.079, 0.099],
      [0.185, -0.005, -0.08, 0.08],
      [0.223, -0.036, -0.092, 0.058],
      [0.253, -0.073, -0.118, 0.039],
      [0.272, -0.119, -0.147, 0.018],
      [0.277, -0.166, -0.17, 0.001],
    ],
    (x, y, z) =>
      chalk
        .clone()
        .lerp(slate, 0.57 * ease(x, 0.212, 0.28))
        .lerp(fawn, 0.48 * ease(Math.abs(z), 0.03, 0.101)),
    1.79
  )
  const cere = surfaceSampler(bill, -0.111, 0.037)
  for (const d of sides) {
    face(m, d, skin)
    const spot = cere(0.167, -0.027, 0.083)
    m.oval([0.167, -0.027, d * spot], [0.024, 0.012, 0.006], 0x463e2d, [-0.427 * d, 0.391 * d, -0.45], 14)
    m.curl(
      [
        [0.127, -0.009, 0.085 * d],
        [0.155, -0.005, 0.082 * d],
        [0.181, -0.016, 0.072 * d],
        [0.199, -0.038, 0.063 * d],
      ],
      [0.001, 0.007, 0.005, 0.001],
      0xfbf2d1,
      12,
      5
    )
    m.curl(
      [
        [0.008, -0.124, d * 0.133],
        [0.079, -0.101, d * 0.109],
        [0.136, -0.078, d * 0.079],
        [0.201, -0.088, d * 0.058],
        [0.243, -0.111, d * 0.03],
      ],
      [0.002, 0.007, 0.005, 0.004, 0.0004],
      0x514731,
      17,
      5
    )
  }
  assign(m, start, 4)
  const jaw = section(
    m,
    [
      [-0.09, -0.097, -0.194, 0.089],
      [-0.024, -0.121, -0.201, 0.112],
      [0.032, -0.133, -0.175, 0.101],
      [0.106, -0.123, -0.156, 0.081],
      [0.17, -0.131, -0.156, 0.061],
      [0.202, -0.145, -0.164, 0.04],
      [0.239, -0.181, -0.183, 0.001],
    ],
    (x, y, z) =>
      pearl
        .clone()
        .lerp(soot, 0.91 * ease(y, -0.15, -0.12) * (1 - ease(Math.abs(z), 0.03, 0.088)))
        .lerp(slate, 0.63 * ease(x, 0.178, 0.247)),
    0.54
  )
  bind(jaw, 5)
  for (const g of m.shapes.slice(start)) g.translate(reach, eye, 0)
}

// The original sole centre is the reference for each set of toes.
// Their low vertices feed the same terrain probes as the mounted horses.
function foot(m, hoof, hind) {
  const { position: p, joints } = hoof.attributes
  const x = p.getX(0) - 0.039,
    z = p.getZ(0)
  const start = m.shapes.length
  const pad = hind ? sepia : slate
  const base = m.oval(
    [x - 0.013, 0.057, z],
    hind ? [0.105, 0.064, 0.086] : [0.057, 0.042, 0.044],
    (_, y) => pad.clone().lerp(hind ? fawn : silver, y * 1.64),
    [0, 0, -0.343],
    16
  )
  const soles = [base]
  if (hind) {
    for (const j of [-1.5, -0.5, 0.5, 1.5]) {
      const u = x + 0.117 - 0.018 * Math.abs(j),
        v = z + j * 0.045
      soles.push(
        m.oval(
          [u, 0.047, v],
          [0.072, 0.052, 0.035],
          (_, y) => sepia.clone().lerp(fawn, 3.93 * y),
          [0, -0.137 * j, -0.176],
          15
        )
      )
      m.curl(
        [
          [u + 0.028, 0.056, v],
          [u + 0.055, 0.042, v + 0.004 * j],
          [u + 0.07, 0.019, v + 0.007 * j],
        ],
        [0.009, 0.012, 0.001],
        0x473525,
        8,
        6
      )
    }
  } else {
    for (const [dx, dz] of [
      [0.25, -0.139],
      [0.314, 0],
      [0.226, 0.155],
      [-0.174, -0.042 * Math.sign(z)],
    ]) {
      const at = (f, y) => [x + dx * f, y, z + dz * f]
      const toe = sweep(
        m,
        [
          [...at(0, 0.069), 0.028],
          [...at(0.17, 0.048), 0.03],
          [...at(0.31, 0.025), 0.024],
          [...at(0.414, 0.026), 0.029],
          [...at(0.524, 0.022), 0.021],
          [...at(0.671, 0.034), 0.024],
          [...at(0.762, 0.042), 0.016],
        ],
        (x, y, z) =>
          slate.clone().lerp(silver, 0.81 * ease(y, 0.018, 0.059) + 0.09 * Math.cos(205 * x + 99 * z)),
        10
      )
      soles.push(toe)
      soles.push(
        m.curl(
          [at(0.698, 0.038), at(0.811, 0.045), at(0.924, 0.034), at(1, 0.002)],
          [0.017, 0.018, 0.011, 0.0007],
          (_, y) => soot.clone().lerp(slate, 9 * y),
          13,
          7
        )
      )
    }
  }
  for (const g of soles) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, 0)
    g.computeVertexNormals()
  }
  assign(m, start, joints.getX(0))
}

export function chimera(m, beast) {
  const torso = m.shapes[0]
  const hooves = m.shapes.filter(
    (g) => g.attributes.joints.getX(0) >= 12 && g.attributes.position.getY(0) < 0.03
  )
  m.shapes = [torso]
  trunk(torso)
  for (const hoof of hooves) foot(m, hoof, hoof.attributes.position.getX(0) < 0)
  for (const foot of beast.feet) if (!foot.hind) shank(m, foot)
  breast(m, torso)
  head(m)
  beast.eye = eye
  beast.reach = reach
  beast.kind = 'chimera'
  beast.bounds = [[-1.347, 0.137, 0.293, 2.29]]
  beast.step = { front: 'talon', hind: 'paw' }
  beast.voice = ['crow', 13.1, 0.205, 18.85, 0.794]
  beast.voiceCue = [18.85, 11.37]
  beast.voiceJoint = 4
  beast.voicePoint = [reach + 0.181, eye - 0.113, 0]
}

export function react(a, t) {
  const { b, id, phase, beast } = a
  const [period, cue] = beast.voiceCue
  const cycle = Math.floor(t / period)
  const s = ((t % period) - cue) * beast.voice[4] * cueSpeed(id, cycle)
  const f = s * 20,
    k = Math.floor(f),
    env = cuts.crow[2]
  const call = mix(env[k] ?? 0, env[k + 1] ?? 0, f - k)
  const inhale = pulse(s, -0.568, -0.088, 0.055, 0.221)
  const lift = pulse(s, -0.215, 0.32, 1.87, 2.405)
  const gaze = drift(t, id, 51, 1.84, 0.138)
  const step = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const bounce = (a.gaitWeight ?? 1) * Math.sin(2 * step + 0.48)
  const tilt = 0.139 * drift(t, id, 63, 2.05, 0.18)
  pivot(
    b[4],
    b[3],
    [reach - 0.126, eye - 0.112, 0],
    tilt,
    0.267 * gaze - 0.188 * lift,
    0.028 * bounce + 0.192 * lift - 0.081 * inhale + 0.057 * call
  )
  pivot(
    b[5],
    b[4],
    [reach - 0.046, eye - 0.141, 0],
    0,
    0,
    -0.296 * call - 0.028 * inhale + 0.015 * Math.sin(2.01 * t + phase)
  )
  // As the neck rises the long tips would sweep across the rider's face.
  // Bend the flexible shafts forward, leaving the roots on the skull.
  const head = b[4].elements
  const close = blink(t, id + 33)
  for (const d of sides) {
    const tipX =
      head[0] * (reach - 0.424 + 0.023 * d) +
      head[4] * (eye + 0.627 + 0.005 * d) +
      head[8] * 0.195 * d +
      head[12]
    const flex = 0.72 * (1 - ease(tipX, 0.128, 0.827))
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach, eye + 0.071, d * 0.093],
      0.036 * Math.sin(4.18 * t + phase + d * 0.167),
      d * 0.048 * call,
      0.065 * bounce - 0.119 * call + 0.084 * inhale - flex
    )
    b[d < 0 ? 8 : 9]
      .makeScale(1, 1 - 0.95 * close, 1)
      .setPosition(0, eye * 0.95 * close, -d * 0.022 * close)
      .premultiply(b[4])
    const ruffle = 0.039 * inhale + 0.017 * call + 0.012 * Math.sin(2.145 * t + phase + 0.182 * d)
    pivot(b[d < 0 ? 24 : 25], b[2], [0.794, 1.44, d * 0.353], -d * ruffle, d * ruffle, -0.037 * lift)
  }
}
