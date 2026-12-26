import { BufferAttribute, Matrix4, Vector3 } from 'three'
import { clamp, color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind, pivot } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

function chaplet(m, slot) {
  // Two hooks of dark hair escape the velvet at the temples.
  for (const d of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const path = [
        [0.24, 0.89, 0.39],
        [0.491, 0.716, 0.467],
        [0.615, 0.523, 0.464],
        [0.709, 0.249, 0.342],
        [0.73, 0.026, 0.274],
        [0.7, -0.089, 0.338],
        [0.636, -0.042, 0.387],
        [0.64, 0.035, 0.384],
      ].map(([x, y, z]) => [d * (x + 0.015 * j), y + 0.029 * j + 0.047 * d, z - 0.038 * j])
      const lock = m.curl(
        path,
        [0.026, 0.063, 0.046, 0.034, 0.003],
        [0x392622, 0x865336, 0x573424][j],
        32,
        7
      )
      bind(lock, slot, 2)
    }
  }
  const point = (a, t, r) => {
    const radius = 0.542 + r * Math.cos(t)
    return [
      radius * Math.sin(a),
      0.984 + r * Math.sin(t) + 0.035 * Math.cos(a),
      1.11 * radius * Math.cos(a) - 0.057,
    ]
  }
  const shadow = color(0x541d23),
    red = color(0xb84229)
  rings(
    m,
    13,
    96,
    (j, a) => {
      const t = (TAU * j) / 12
      return point(a, t, 0.166 + 0.019 * Math.cos(12 * a - t))
    },
    (x, y, z, i) =>
      shadow
        .clone()
        .lerp(red, 0.49 + 0.39 * Math.cos((TAU * (i % 96)) / 8 - (TAU * Math.floor(i / 96)) / 12))
  )
  for (const d of [-1, 1]) {
    const cord = Array.from({ length: 121 }, (_, i) => {
      const a = (TAU * i) / 120
      return point(a, 0.44 * d * Math.sin(6 * a), 0.177 + 0.019 * d * Math.cos(6 * a))
    })
    m.curl(cord, [0.017, 0.017], d < 0 ? 0xd1963f : 0xf6d58c, 156, 6)
  }
  for (let i = 0; i < 12; i++) {
    const p = point(((i + 0.5) * TAU) / 12, 0, 0.171)
    m.oval(p, [0.041, 0.054, 0.041], 0xf4e1bc, [], 9)
  }
}

function blackberry(m) {
  // Stagger the drupelets around an indigo heart. Each has its own
  // wax bloom and two dabs of pearl on the upper left shoulder.
  const ink = color(0x151933),
    light = color(0x83bdc4),
    white = color(0xfff1d8)
  m.oval([0, 2.387, -0.057], [1.101, 1.241, 1.072], 0x151e35, [], 22)
  const rows = [
    [6, 0.547, 1.495, 0.385],
    [9, 0.888, 1.948, 0.398],
    [10, 1.024, 2.462, 0.41],
    [9, 0.89, 2.978, 0.385],
    [6, 0.532, 3.39, 0.352],
  ]
  for (const [j, [n, r, y, size]] of rows.entries()) {
    for (let k = 0; k < n; k++) {
      const a = (TAU * (k + 0.47 * j)) / n + 0.036 * Math.sin(k * 2.92 + j)
      const q = size * (1 + 0.063 * Math.sin(5 * a + 3 * j))
      const x = r * Math.sin(a),
        h = y + 0.047 * Math.cos(3 * a + 2 * j),
        z = r * Math.cos(a) - 0.057
      const blue = color([0x21557d, 0x285384, 0x185375, 0x315b86, 0x2e708c][(k + 2 * j) % 5])
      const glaze = 0.76 + 0.092 * j - 0.11 * x
      m.oval(
        [x, h, z],
        [q, 1.025 * q, q],
        (u, v, w) => {
          const dx = (u - x) / q,
            dy = (v - h) / (1.025 * q),
            dz = (w - z) / q
          const face = dx * Math.sin(a) + dz * Math.cos(a)
          const side = dx * Math.cos(a) - dz * Math.sin(a)
          const glow = clamp(0.32 + 0.38 * face + 0.32 * dy - 0.16 * dx)
          const blush = Math.exp(-6 * ((side + 0.34) ** 2 + (dy - 0.49) ** 2)) * clamp(face)
          return ink
            .clone()
            .lerp(blue, clamp(1.36 * glow))
            .lerp(light, 0.43 * blush + 0.22 * glow ** 4)
            .multiplyScalar(glaze * (1 + 0.033 * Math.cos(19 * dy + 7 * side)))
            .lerp(white, 0.16 * blush ** 3)
        },
        [],
        16
      )
      for (const [angle, up, scale] of [
        [a - 0.43, 0.57, 0.079],
        [a - 0.21, 0.69, 0.034],
      ]) {
        const s = q * Math.sqrt(1 - up ** 2)
        m.oval(
          [x + s * Math.sin(angle), h + 1.025 * q * up, z + s * Math.cos(angle)],
          [q * scale, q * scale * 1.28, q * scale],
          0xe3f0df,
          [],
          7
        )
      }
    }
  }
}

function leaf(m, base, angle, length, rise, fall, width) {
  const [x, y, z] = base
  const stations = Array.from({ length: 17 }, (_, i) => {
    const t = i / 16
    const a = angle + 0.17 * t
    const breadth = width * Math.sin(Math.PI * t) ** 0.74 * (1.19 - 0.4 * t) * (i % 2 ? 0.87 : 1)
    return [
      x + length * t * Math.sin(a),
      y + rise * t - fall * t * t,
      z + length * t * Math.cos(a),
      0.003 + breadth,
      0.002 + 0.24 * breadth,
    ]
  })
  const tones = [0xb3b05a, 0x819136, 0x556f2d, 0x3c542a, 0x223e27, 0x334523, 0x405b2a, 0x739040].map(
    color
  )
  const blade = sweep(m, stations, (x, y, z, i) => tones[i % 8], 8, [0, 1, 0])
  const p = blade.attributes.position
  const at = (i, k = 0) => [p.getX(8 * i + k), p.getY(8 * i + k), p.getZ(8 * i + k)]
  m.curl(
    stations.map((_, i) => at(i)),
    [0.021, 0.014, 0.002],
    0xd4bb5d,
    24,
    5
  )
  for (let i = 2; i <= 10; i += 4)
    for (const d of [1, 7])
      m.curl([at(i), at(i + 1, d), at(i + 3, d === 1 ? 2 : 6)], [0.011, 0.009, 0.001], 0xb3ab51, 8, 5)
}

function spray(m, slot) {
  const base = [0, 3.564, -0.057]
  for (let j = 0; j < 5; j++)
    leaf(m, base, (TAU * j) / 5 + 0.38, 1.12, 0.97 + 0.186 * Math.sin(4 * j), 1.14, 0.23)
  const start = m.shapes.length
  const fork = [-0.212, 4.334, -0.395]
  m.curl(
    [
      [0, 3.31, -0.057],
      base,
      [-0.045, 3.946, -0.154],
      fork,
      [-0.61, 4.682, -0.753],
      [-1.095, 4.743, -0.859],
      [-1.438, 4.577, -0.909],
      [-1.45, 4.37, -0.948],
      [-1.294, 4.302, -0.975],
      [-1.231, 4.412, -0.985],
    ],
    [0.122, 0.076, 0.05, 0.038, 0.021, 0.003],
    (x, y, z) => color(0x937633).multiplyScalar(0.95 + 0.26 * Math.sin(x * 11 + y * 8)),
    54,
    9
  )
  leaf(m, fork, 1.731, 1.824, 1.227, 1.649, 0.384)
  leaf(m, fork, 0.127, 1.251, 1.094, 1.36, 0.291)
  for (let i = start; i < m.shapes.length; i++) bind(m.shapes[i], slot, 13, 1)
  return base
}

export function bramble(w, a) {
  const { b } = a
  a.o.name = 'Всадник с синей ежевикой'
  // Sit clear of the backward sweep of the horns, even at the crest of the call.
  a.o.rotation.x = 0.036
  a.o.position.x = -0.412
  // A long, slightly crooked nose above a square chin. Ash at the
  // temples, narrow eyelids and a wiry chest under powerful shoulders.
  b[27].elements.splice(0, 8, 0.68, -0.11, 0.76, 0.38, 0.21, 0.54, 0.18, -0.41)
  b[30].fromArray([
    -0.26, 0.86, 0.46, 0.24, -0.41, 0.85, 0.34, -0.28, 0.21, 0.57, -0.35, -0.61, -0.38, 0.45, 0.33, 0.86,
  ])
  b[31].elements.splice(0, 7, 0.73, -0.57, -0.44, 0.72, -0.37, -0.49, 0.59)
  const [period, call] = a.mount.beast.voiceCue
  a.character = {
    name: a.o.name,
    cue: [period, call + 2.21],
    voice: 'chuckle',
    rate: 0.883,
    look: -0.97,
    pitch: -0.42,
    brace: 0.59,
    clutch: 0.47,
    breath: 4.57,
  }
  // Open the near hand outwards on the first laugh, followed by a
  // small second lift. Both palms remain outside the goat's shoulders.
  a.carry = (d, wrist, target) => {
    const [x, y, z] = wrist
    const { glance, braced, lip } = a.character
    const lift = d < 0 ? 0.42 * glance + 0.76 * braced + 0.134 * lip : 0
    const gait = (a.mount.rideTime ?? 0) * a.mount.pace + a.mount.phase
    const rock = Math.sin(gait + d)
    pivot(
      target,
      b[1],
      wrist,
      0.38 - 0.61 * lift,
      d * (0.61 + 0.4 * lift),
      0.07 + 0.73 * lift,
      d * (0.329 + 0.158 * lift + 0.009 * rock) - x,
      0.339 + 0.183 * lift + 0.018 * rock - y,
      0.377 - 0.074 * lift + 0.017 * d - z
    )
  }
  const m = new Model(w, a.u, a.v, 'Ежевика с жемчужинами на бархате')
  const { slot } = a.body.face
  chaplet(m, slot)
  blackberry(m)
  const stem = new Vector3(...spray(m, slot)).applyMatrix4(b[28]).toArray()
  assign(m, 0, slot)
  const fruit = m.mesh(w.flesh)
  fruit.name = m.name
  const g = fruit.geometry.applyMatrix4(b[28])
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  // Only this mesh borrows the upper arm slot for the springing stem.
  const palette = b.slice()
  const twig = (palette[13] = new Matrix4().copy(b[slot]))
  const act = a.update
  a.update = (actor, t, eye, d) => {
    act(actor, t, eye, d)
    const gait = (a.mount.rideTime ?? t) * a.mount.pace + a.mount.phase
    const dip = (a.mount.gaitWeight ?? 1) * Math.sin(2 * gait - 0.84)
    const breeze = Math.sin(1.63 * t + 0.37 * Math.sin(t * 3.3))
    pivot(twig, b[slot], stem, 0.105 * dip, 0.061 * breeze, 0.086 * breeze - 0.057 * dip)
  }
  fruit.onBeforeRender = (_r, _s, _c, _g, material) => {
    if (!material.defines?.ARTICULATED) return
    material.uniforms.bones.value = palette
    material.uniformsNeedUpdate = true
  }
  a.o.add(fruit)
}
