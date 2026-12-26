import { BufferAttribute } from 'three'
import { TAU, color } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

// The split wave over the forehead ends in two unequal pin curls.
// Fine strands turn back inside the roll, leaving the ear exposed.
function waves(m, slot) {
  for (const d of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const path = [
        [0.12, 0.791, 0.394],
        [0.09 + 0.097 * d, 0.653, 0.671],
        [0.342 * d, 0.522 + 0.067 * d, 0.673],
        [0.543 * d, 0.453 + 0.074 * d, 0.567],
        [0.655 * d, 0.468, 0.379],
        [0.746 * d, 0.353, 0.217],
        [0.768 * d, 0.165, 0.162],
        [0.752 * d, 0.04 + 0.048 * d, 0.22],
        [0.719 * d, 0.074 + 0.048 * d, 0.326],
        [0.707 * d, 0.172 + 0.048 * d, 0.325],
        [0.711 * d, 0.178 + 0.048 * d, 0.263],
      ].map(([x, y, z], i) => {
        const turn = i * 0.71 + (j * TAU) / 3
        return [x + d * 0.027 * Math.cos(turn), y + 0.043 * Math.sin(turn), z + 0.031 * Math.cos(turn)]
      })
      const tint = color([0x64311f, 0x915533, 0x512e24][j])
      const lock = m.curl(
        path,
        [0.022, 0.068, 0.063, 0.047, 0.033, 0.003],
        (x, y, z) => tint.clone().multiplyScalar(1 + 0.156 * Math.cos(73 * y + 42 * z)),
        44,
        8
      )
      bind(lock, slot, 2)
    }
    // A turquoise seed set in a small gold stud picks up the blue wing.
    m.oval([0.714 * d, -0.227, 0.039], [0.05, 0.064, 0.052], 0xdca24b, [], 11)
    m.oval([0.745 * d, -0.23, 0.064], [0.032, 0.046, 0.033], 0x227780, [], 10)
    m.oval([0.763 * d, -0.215, 0.085], [0.01, 0.014, 0.01], 0xf6f1ce, [], 6)
  }
}

function garland(m) {
  // The folded leaves wrap a circular pad of moss. The top stays
  // level at y = 1.19 out to radius 0.73 beneath the kingfisher.
  const profile = [
    [0, 0.805],
    [0.474, 0.822],
    [0.618, 0.874],
    [0.709, 0.947],
    [0.774, 1.031],
    [0.793, 1.102],
    [0.769, 1.164],
    [0.73, 1.19],
    [0.662, 1.19],
    [0.529, 1.19],
    [0.398, 1.19],
    [0.258, 1.19],
    [0.132, 1.19],
    [0, 1.19],
  ]
  const moss = color(0x5e6e32)
  rings(
    m,
    profile.length,
    112,
    (j, t) => {
      const [r, y] = profile[j]
      return [r * Math.sin(t), y, r * Math.cos(t) - 0.057]
    },
    (x, y, z) => moss.clone().multiplyScalar(0.52 + 1.56 * (y - 0.805) + 0.15 * Math.cos(94 * x + 62 * z))
  )

  const count = 14
  for (let i = 0; i < count; i++) {
    const t = (TAU * i) / count,
      s = Math.sin(t),
      c = Math.cos(t)
    const point = (u, y, r) => [r * s + u * c, y, r * c - u * s - 0.057]
    for (const d of [-1, 1]) {
      const leaf = [0.01, 0.052, 0.069, 0.049, 0.001].map((width, j) => {
        const f = j / 4
        return [
          ...point(0.255 * f, 1.018 + d * 0.129 * f, 0.755 + 0.037 * f + 0.047 * Math.sin(Math.PI * f)),
          width,
          0.016,
        ]
      })
      const green = color(d < 0 ? 0x46603a : 0x7d8d42)
      sweep(
        m,
        leaf,
        (x, y, z, k) =>
          green.clone().multiplyScalar([1.69, 1.07, 0.88, 0.61, 0.49, 0.62, 0.76, 1.01][k % 8]),
        8,
        [s, 0, c]
      )
    }
    // Each dog rose opens outward. Curl the five broad petals up
    // from a dark throat and lighten their thin outer edges.
    const y = 1.017 + 0.021 * Math.sin(i * 2.23)
    const size = 0.136 + 0.014 * Math.cos(3 * i)
    const blush = color([0xc84940, 0xffe0b8, 0xe78c74, 0xffefcb][i % 4])
    const throat = color(0x983527)
    for (let k = 0; k < 5; k++) {
      const a = (TAU * k) / 5 + 0.51 * i
      const petal = [0.062, 0.283, 0.378, 0.339, 0.209, 0.008].map((width, j) => {
        const f = j / 5
        const r = size * (0.084 + 0.918 * f)
        return [
          ...point(
            r * Math.cos(a),
            y + r * Math.sin(a),
            0.809 + 0.054 * f * f + 0.008 * Math.sin(k * 3 + i)
          ),
          size * width,
          0.012,
        ]
      })
      sweep(
        m,
        petal,
        (x, y, z, j) => throat.clone().lerp(blush, Math.min(1, 0.24 + 0.197 * Math.floor(j / 6))),
        6,
        [s, 0, c]
      )
    }
    m.oval(point(0, y, 0.826), [0.043, 0.041, 0.037], 0xd98923, [0, t, 0], 10)
    m.oval(point(-0.007, y + 0.012, 0.852), [0.027, 0.023, 0.014], 0xffdc69, [0, t, 0], 8)
  }
}

export function fawn(w, a) {
  const { b } = a
  a.o.name = 'Всадница с зимородком'
  // Sit upright between the branching antlers and the second rider.
  a.o.rotation.x = 0.046
  // Rounded cheeks above a tapering jaw, a short upturned nose,
  // long eyelids and a wide mouth. Keep the crown circular and level.
  b[27].elements.splice(0, 8, 0.29, -0.31, -0.48, 0.24, 0, 0.43, -0.27, -0.21)
  b[30].fromArray([
    0, -0.79, 0.74, 0, 0.65, -0.55, 0.34, 0, 0.21, -0.72, -0.68, 0.41, 0.29, 0.84, -0.69, 0.49,
  ])
  b[31].elements.splice(0, 7, -0.58, 0.23, -0.43, -0.54, 0.27, -0.26, 0.78)
  b[31].elements[13] = 0
  // She lifts her eyes at the whistle, then laughs as her grip tightens.
  a.character = {
    name: a.o.name,
    cue: [22.1, 5.1],
    voice: 'laugh',
    rate: 1.1,
    look: -0.79,
    pitch: -0.84,
    brace: 0.49,
    clutch: 0.82,
    breath: 3.65,
  }
  const m = new Model(w, a.u, a.v, 'Венок из цветов шиповника')
  const { slot } = a.body.face
  waves(m, slot)
  garland(m)
  assign(m, 0, slot)
  const pad = m.mesh(w.flesh)
  const g = pad.geometry.applyMatrix4(b[28])
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  pad.name = m.name
  pad.onBeforeRender = a.o.onBeforeRender
  a.o.add(pad)
}
