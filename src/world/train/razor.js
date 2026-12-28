import { cueSpeed } from '../events.js'
import { MathUtils, Vector3 } from 'three'
import { cuts } from '../../foley.js'
import { color, mix, clamp } from '../../paint.js'
import { bind, blink, drift, pivot, pulse, random } from '../rig.js'
import { rings, surfaceSampler } from '../sculpt.js'
import { clearHead } from '../footing.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const rust = color(0x883e26),
  copper = color(0xc57d43),
  tar = color(0x2f211e),
  straw = color(0xe4bc80)
const pad = [1.774, 0.716, 0],
  nose = 24
const ear = (d) => [1.045, 1.197, 0.182 * d]

// A deep breast and a thick shield over the shoulder. Keep the rider's
// seat clear and sink the folded end of the short neck inside the jowl.
function mantle(m, skin) {
  const { position: p, color: c, joints: j } = skin.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const shoulder = bell((x - 0.62 + 0.29 * (y - 1.09)) / 0.232) * bell((y - 1.092) / 0.423)
    const flank = bell((x + 0.437 + 0.47 * (y - 1)) / 0.142) * bell((y - 1.017) / 0.279)
    const ham = bell((x + 0.797 - 0.27 * (y - 1)) / 0.242) * bell((y - 1.086) / 0.306)
    const rib = bell((x - 0.144) / 0.314) * bell((y - 0.702) / 0.251)
    const neck = j.getX(i) === 3 ? 1 - j.getZ(i) / 255 : j.getY(i) === 3 ? j.getZ(i) / 255 : 0
    const fold = ease(neck, 0.04, 0.31)
    const crest = ease(y, 1.218, 1.541) * bell(z / 0.189) * ease(x, 0.384, 0.554)
    const side = ease(Math.abs(z), 0.066, 0.308) * (1 - ease(y, 1.08, 1.304))
    p.setXYZ(
      i,
      mix(x, 0.946, fold),
      mix(y - 0.093 * rib + 0.066 * crest, 1.054, fold * 0.88),
      (z + Math.sign(z) * side * (0.048 * shoulder - 0.025 * flank + 0.022 * ham)) * (1 - 0.66 * fold)
    )
    const hair = Math.sin(55 * y - 28 * x + 2 * Math.cos(13 * z + 9 * x))
    const soot = 1 - ease(y + hair * 0.04, 0.262, 0.839)
    dye
      .copy(rust)
      .lerp(copper, 0.35 * shoulder + 0.244 * ham + 0.12 * rib)
      .lerp(tar, clamp(0.87 * soot + 0.58 * flank + 0.674 * crest))
      .multiplyScalar(0.95 + 0.084 * hair + 0.08 * Math.cos(18 * x - 5 * y + 9 * z))
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  skin.computeVertexNormals()

  // Follow the top of each ring across the moving shoulder. The two
  // outer ranks of chestnut hairs lie lower than the black central ridge.
  const weight = (i) => (j.getX(i) === 2 ? 1 - j.getZ(i) / 255 : j.getZ(i) / 255)
  const count = m.world.cpu ? 19 : 33
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1),
      row = 9.46 + 1.54 * u,
      k = Math.floor(row) * 24
    const along = (f) => mix(f(k), f(k + 24), row % 1)
    const x = along((k) => p.getX(k)),
      y = along((k) => p.getY(k))
    for (const d of [-1, 0, 1]) {
      const h =
        (0.092 + 0.186 * Math.sin(Math.PI * u) ** 0.74) *
        (d ? 0.66 : 1) *
        (0.78 + 0.43 * random(i, 32 + d))
      const z = d * (0.062 + 0.052 * random(i, 40 + d))
      const tip = x - 0.067 - 0.206 * h
      const shade = d ? rust : tar,
        shine = random(i, 51 + d)
      const lock = m.curl(
        [
          [x, y - 0.09, z * 0.69],
          [x - 0.017, y - 0.008, z],
          [x - 0.044, y + 0.56 * h, z * 1.13],
          [tip, y + h, z * 1.4 + 0.027 * Math.sin(i * 1.97)],
        ],
        [0.014, 0.032, 0.019, 0.0004],
        (_, v) =>
          shade
            .clone()
            .lerp(tar, 0.26)
            .lerp(shine > 0.858 ? straw : copper, (0.14 + 0.53 * shine) * ease(v, y, y + h)),
        8,
        5
      )
      bind(lock, 1, 2, along(weight))
    }
  }
}

// Long wedge from poll to nose. The shallow groove behind the brow
// continues down the cheek, ending in a pale brush of guard hairs.
function head(m) {
  const stations = [
    [0.65, 1.25, 0.81, 0.142],
    [0.795, 1.458, 0.683, 0.301],
    [0.987, 1.393, 0.673, 0.343],
    [1.145, 1.298, 0.694, 0.311],
    [1.283, 1.17, 0.7, 0.231],
    [1.423, 1.013, 0.667, 0.184],
    [1.58, 0.867, 0.631, 0.121],
    [1.691, 0.811, 0.612, 0.107],
    [1.769, 0.806, 0.639, 0.108],
    [1.791, 0.729, 0.705, 0.011],
  ]
  const rows = stations.flatMap((v, i) =>
    [0, 0.25, 0.5, 0.75].map((t) =>
      v.map(
        (x, k) =>
          x +
          0.5 * (1 - t) ** 2 * ((stations[i - 1] ?? v)[k] - x) +
          0.5 * t * t * ((stations[i + 1] ?? v)[k] - x)
      )
    )
  )
  const orbit = (x, y) => bell((x - 1.25) / 0.095) * bell((y - 1.028) / 0.058)
  const brow = (x, y) => bell((x - 1.216) / 0.129) * bell((y - 1.098 + 0.46 * (x - 1.215)) / 0.041)
  const cheek = (x, y) => bell((x - 1.103) / 0.15) * bell((y - 0.869) / 0.087)
  const skull = rings(
    m,
    rows.length,
    m.world.cpu ? 32 : 52,
    (i, t) => {
      const [x, top, bottom, w] = rows[i]
      const y = mix(bottom, top, 0.5 + 0.5 * Math.cos(t))
      const z = Math.sin(t) * (w + 0.036 * cheek(x, y) - 0.021 * orbit(x, y) + 0.025 * brow(x, y))
      return [x, y, z]
    },
    (x, y, z) => {
      const stripe = bell((y - 0.958 + 0.446 * (x - 1.224)) / 0.028) * bell((x - 1.306) / 0.124)
      const bridge = bell(z / 0.047) * ease(y + 0.86 * x, 2.086, 2.205)
      return rust
        .clone()
        .lerp(tar, clamp(0.83 * orbit(x, y) + 0.416 * stripe + 0.72 * ease(x, 1.283, 1.727)))
        .lerp(straw, 0.42 * brow(x, y) + 0.217 * cheek(x, y) + 0.24 * bridge)
        .multiplyScalar(0.946 + 0.085 * Math.cos(73 * y - 39 * x + 17 * z))
    }
  )
  bind(skull, 3, 4, (x) => ease(x, 0.703, 1.023))
  const skin = surfaceSampler(skull, 0.633, 1.192)
  const jaw = m.oval(
    [1.324, 0.683, 0],
    [0.368, 0.102, 0.174],
    (x, y) => color(0x94472b).lerp(tar, ease(y + 0.247 * x, 0.994, 1.038)),
    [0, 0, -0.237],
    26
  )
  const p = jaw.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * (1 - 0.33 * ease(p.getX(i), 1.195, 1.564)))
  jaw.computeVertexNormals()
  bind(jaw, 5)
  bind(m.oval([1.489, 0.654, 0], [0.169, 0.038, 0.092], 0x693128, [0, 0, -0.211], 17), 5)
  for (const d of [-1, 1]) {
    const slot = d < 0 ? 8 : 9
    const z = skin(1.25, 1.028, 0.217)
    const rot = [0, d * 0.47, -0.19]
    bind(m.oval([1.25, 1.028, z * d], [0.054, 0.031, 0.025], 0x201516, rot, 19), slot)
    bind(m.oval([1.262, 1.027, (z + 0.014) * d], [0.029, 0.023, 0.012], 0xb47432, rot, 15), slot)
    bind(m.oval([1.266, 1.027, (z + 0.022) * d], [0.019, 0.017, 0.009], 0x180e0b, rot, 14), slot)
    bind(m.oval([1.273, 1.036, (z + 0.03) * d], [0.005, 0.005, 0.005], 0xffe6bc, [], 8), slot)
    for (const side of [-1, 1]) {
      const lid = Array.from({ length: 9 }, (_, i) => {
        const t = i / 8,
          x = 1.189 + 0.121 * t,
          y = 1.041 - 0.025 * t + side * 0.029 * Math.sin(Math.PI * t)
        return [x, y, d * (skin(x, y, z) + 0.007)]
      })
      bind(m.curl(lid, [0.003, 0.011, 0.008, 0.001], side > 0 ? 0x42211a : 0xb66a40, 15, 6), slot)
    }
    for (let i = 0; i < (m.world.cpu ? 22 : 42); i++) {
      const x = 1.053 + 0.175 * random(i, 91),
        y = 0.78 + 0.192 * random(i, 28 + d),
        z = skin(x, y, 0.238)
      const l = 0.067 + 0.091 * random(i, 3 + d)
      bind(
        m.curl(
          [
            [x, y, d * (z - 0.018)],
            [x - l * 0.44, y - l * 0.214, d * (z + 0.041)],
            [x - l, y - l * 0.513, d * (z + 0.077)],
          ],
          [0.008, 0.014, 0.0004],
          i % 6 === 0 ? 0xbc7845 : i % 3 ? 0x75321f : 0x42251f,
          6,
          4
        ),
        4
      )
    }
    // Scuffed lower canine, worn short on one side, and the little
    // upper whet against which it slides as the mandible opens.
    const enamel = (x, y) => color(0x99612f).lerp(color(0xffedbf), ease(y, 0.624, 0.801))
    const path = [
      [1.402, 0.633, 0.081],
      [1.475, 0.662, 0.149],
      [1.522, 0.736, 0.189],
      [1.505, 0.805, 0.211],
      [1.424, 0.902, 0.228],
    ]
    const points = d > 0 ? path : path.slice(0, -1)
    if (d < 0) bind(m.oval([1.505, 0.805, -0.211], [0.015, 0.007, 0.015], enamel, [0, 0, 0.37], 11), 5)
    bind(
      m.curl(
        points.map(([x, y, z]) => [x, y, d * z]),
        d > 0 ? [0.045, 0.034, 0.026, 0.014, 0.001] : [0.045, 0.034, 0.026, 0.015],
        enamel,
        18,
        9
      ),
      5
    )
    bind(
      m.curl(
        [
          [1.409, 0.76, d * 0.129],
          [1.444, 0.724, d * 0.18],
          [1.437, 0.688, d * 0.204],
          [1.414, 0.67, d * 0.213],
        ],
        [0.032, 0.025, 0.016, 0.001],
        enamel,
        13,
        8
      ),
      4
    )
  }
}

// Recess both nostrils into the forward face of a flattened oval disc.
function snout(m) {
  const [cx, cy] = pad
  const pit = (v, z) => Math.hypot((v - 0.006) / 0.042, (Math.abs(z) - 0.06 - 0.21 * v) / 0.022)
  const disc = rings(
    m,
    31,
    m.world.cpu ? 36 : 60,
    (i, t) => {
      const f = i / 30,
        r = f < 0.2 ? 0.51 + 0.49 * Math.sin(2.5 * Math.PI * f) : Math.cos(((f - 0.2) * Math.PI) / 1.6)
      const v = 0.103 * r * Math.cos(t),
        z = 0.138 * r * Math.sin(t) * (1 + 0.968 * v)
      const a = pit(v, z)
      const dx =
        f < 0.2
          ? -0.05 + 0.25 * f
          : 0.046 * (1 - r ** 4) - 0.037 * bell(a) + 0.009 * bell((a - 1.42) / 0.35)
      return [cx + dx - 0.23 * v, cy + v, z]
    },
    (x, y, z) => {
      const a = pit(y - cy, z)
      return color(0x743f35)
        .lerp(color(0xc8896a), 0.49 * bell((a - 1.43) / 0.42))
        .lerp(tar, 0.523 * bell(z / 0.018))
        .multiplyScalar(0.132 + 0.872 * ease(a, 0.597, 1.193))
    }
  )
  bind(disc, nose)
}

export function razor(m, beast) {
  const skin = m.shapes[0]
  const ears = m.shapes.filter((g) => [6, 7].includes(g.attributes.joints.getX(0)))
  const feet = m.shapes.filter(
    ({ attributes: { position: p, joints: j } }) => j.getX(0) >= 12 && p.getY(0) < 0.035
  )
  m.shapes = [skin]
  mantle(m, skin)
  head(m)
  snout(m)
  for (const g of ears) {
    const { position: p, color: c, joints: j } = g.attributes
    const d = j.getX(0) === 6 ? -1 : 1
    const [u, v, w] = ear(d)
    g.translate(-beast.reach, -beast.eye, 0).rotateY(0.086).rotateZ(-0.36)
    const dye = color(0)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + 0.096,
        y = p.getY(i) - 0.081,
        z = p.getZ(i) - 0.132 * d
      const t = clamp((y + 0.24 * z * d) / 0.32)
      p.setXYZ(i, u + x + 0.215 * t, v + y * (1.17 + d * 0.189), w + 0.864 * z)
      dye
        .fromBufferAttribute(c, i)
        .lerp(rust, 0.4)
        .lerp(tar, 0.92 * ease(t, 0.626, 0.994))
      c.setXYZ(i, dye.r, dye.g, dye.b)
    }
    g.computeVertexNormals()
    m.shapes.push(g)
  }
  for (const hoof of feet) {
    const { position: p, joints: j } = hoof.attributes
    const x = p.getX(0),
      z = p.getZ(0),
      slot = j.getX(0)
    for (const d of [-1, 1]) {
      const toe = hoof.clone(),
        v = toe.attributes.position
      for (let i = 0; i < v.count; i++) {
        const u = v.getX(i) - x,
          y = v.getY(i)
        v.setXYZ(
          i,
          x + u * 1.046,
          y,
          z + d * (0.039 + 0.069 * u - 0.081 * y) + (v.getZ(i) - z) * (0.498 - 0.74 * u)
        )
      }
      toe.computeVertexNormals()
      m.shapes.push(toe)
      bind(
        m.curl(
          [
            [x - 0.081, 0.164, z + d * 0.021],
            [x - 0.123, 0.128, z + d * 0.04],
            [x - 0.139, 0.086, z + d * 0.053],
          ],
          [0.017, 0.022, 0.002],
          0x39211a,
          8,
          6
        ),
        slot
      )
    }
  }
  const tail = m.curl(
    [
      [-0.927, 1.288, 0],
      [-1.176, 1.301, 0],
      [-1.286, 1.151, 0.031],
      [-1.322, 0.937, 0.044],
      [-1.434, 0.861, 0.057],
    ],
    [0.042, 0.032, 0.023, 0.019, 0.012],
    0x642e20,
    22,
    8
  )
  bind(tail, 10, 11, (x, y) => 1 - ease(y, 0.923, 1.213))
  for (let i = 0; i < 11; i++) {
    const f = 0.036 * Math.sin(i * 2.31)
    bind(
      m.curl(
        [
          [-1.312, 0.968, 0.044],
          [-1.408, 0.866 + f, 0.05 + 0.037 * Math.cos(i * 2.31)],
          [-1.568 + f, 0.839 + f, 0.08 + f],
        ],
        [0.009, 0.022, 0.001],
        i % 4 ? 0x33201b : 0x844426,
        8,
        5
      ),
      11
    )
  }
  beast.reach = 1.25
  beast.eye = 1.028
  beast.voice = ['grunt', 11.6, 0.23, 16.7, 1.093]
  beast.voiceCue = [16.7, 4.39]
  beast.voicePoint = pad
  beast.voiceJoint = nose
}

const tip = new Vector3()
export function react(a, t) {
  const {
    b,
    id,
    phase,
    beast: {
      voice,
      voiceCue: [period, cue],
    },
  } = a
  const u = t % period
  const s = (u - cue) * voice[4] * cueSpeed(id, Math.floor(t / period))
  const f = 20 * s,
    k = Math.floor(f),
    env = cuts.grunt[2]
  const grunt = mix(env[k] ?? 0, env[k + 1] ?? 0, f - k)
  const lift = pulse(s, -0.339, 0.203, 1.96, 2.688)
  const root = pulse(u, 0.467, 1.52, 3.05, 4.326) + pulse(u, 9.89, 11.177, 12.29, 13.589)
  const sweep = root * Math.sin(5.41 * u + phase)
  const sniff = root * (0.5 + 0.5 * Math.sin(13.21 * u + phase))
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const stride = 2 * ((a.rideTime ?? t) * (a.pace ?? 0) + phase)
  const nod = 0.033 * (a.gaitWeight ?? 1) * Math.sin(stride - 0.42)
  pivot(
    b[4],
    b[3],
    [0.876, 1.09, 0],
    -0.153 * sweep,
    0.263 * sweep + 0.176 * lift + 0.105 * drift(t, id, 21, 2.89),
    nod - 0.468 * root + 0.061 * sniff + 0.231 * lift + 0.075 * grunt
  )
  // Each sweep dips twice. Keep the low edge clear during the downward
  // part of a stride, including the spring inherited from the shoulder.
  const height = tip.fromArray(pad).applyMatrix4(b[4]).y
  b[4].elements[13] += Math.max(0, 0.182 - height)
  pivot(b[5], b[4], [1.103, 0.798, 0], 0, 0, -0.009 * breath - 0.145 * grunt - 0.021 * lift)
  const closed = blink(t, id + 33)
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase) % (4.36 + d * 0.513), 1.167, 1.298, 1.406, 1.764)
    const tune = drift(t, id, 27 + d, 1.877)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      ear(d),
      d * (0.31 * flick + 0.107 * tune - 0.136 * root),
      d * (0.24 * tune + 0.38 * flick - 0.157 * lift),
      0.243 * flick + 0.085 * grunt - 0.138 * root
    )
    b[d < 0 ? 8 : 9]
      .makeScale(1, 1 - 0.953 * closed, 1)
      .setPosition(0, 1.028 * 0.953 * closed, -d * 0.014 * closed)
      .premultiply(b[4])
  }
  pivot(
    b[11],
    b[10],
    [-1.284, 1.148, 0.03],
    0.17 * Math.sin(stride) + 0.49 * lift,
    0.34 * sweep,
    0.114 * root - 0.32 * grunt
  )
  const flare = 0.026 * breath + 0.088 * sniff + 0.119 * grunt
  b[nose]
    .makeScale(1, 1 + flare, 1 + flare)
    .setPosition(0.009 * sniff, -pad[1] * flare + 0.009 * grunt, 0.008 * sweep)
    .premultiply(b[4])
  clearHead(a, nose)
}
