import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, fb, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { placeParts, rings } from '../sculpt.js'

// The large die above the candle has adjacent five and two (the two
// normally opposes five). Keep the visible order even on a walk around it.
// The unseen reverse faces are inferred. The tiny dice on the raised
// board and the players' thrown die are separate objects.
const five = [
  [-0.279, 0.26],
  [0.277, 0.239],
  [0.002, 0.013],
  [-0.268, -0.262],
  [0.294, -0.256],
]
const two = [
  [-0.276, 0.258],
  [0.274, -0.241],
]
const sides = [
  [0, 0, five],
  [0, Math.PI / 2, two],
  [-Math.PI / 2, 0, five.filter((_, i) => i !== 2)],
  [0, Math.PI, [[0, 0]]],
  [0, -Math.PI / 2, [...two, [0, 0]]],
  [Math.PI / 2, 0, [...five.slice(0, 2), ...five.slice(3), [-0.281, 0], [0.279, 0]]],
]
const ivory = color(0xf5e8c9),
  sienna = color(0xad865b)
function bone(x, y, z) {
  const bands = 0.056 * Math.sin(153 * y + 17 * z + 4 * Math.sin(7 * x))
  const stain =
    0.17 + 0.245 * fb(10 * x - 19 * z, 21 * y + 2 * x) + 0.13 * fb(68 * x + 83 * z, 62 * y) + bands
  const worn = Math.max(0, Math.abs(x) + Math.abs(y) + Math.abs(z) - 1.18)
  return ivory.clone().lerp(sienna, stain + 0.84 * worn)
}
function pip(m, x, y, k) {
  // Raised lip, dark incised rim, ivory plug, a smaller spot of ink.
  // Each ring is slightly eccentric like the circles on the panel.
  const profile = [
    [0.092, -0.001, 0xc3a273],
    [0.081, 0.002, 0xa38350],
    [0.073, 0.003, 0x34251c],
    [0.058, 0.002, 0x171417],
    [0.048, 0.0007, 0x211712],
    [0.044, 0.0013, 0x9c7c4c],
    [0.038, 0.0024, 0xe1c79c],
    [0.023, 0.0025, 0xf8edcd],
    [0.019, 0.0028, 0x301d12],
    [0.012, 0.0024, 0x100d10],
    [0.00001, 0.0015, 0x100d10],
  ]
  const n = m.world.cpu ? 12 : 22
  rings(
    m,
    profile.length,
    n,
    (i, a) => {
      const [r, h] = profile[i]
      const edge = r * (1 + 0.042 * Math.sin(3 * a + 0.79 * k) + 0.018 * Math.cos(6 * a + k))
      return [
        x + 0.003 * Math.sin(k + i * 0.32) + Math.cos(a) * edge,
        y + Math.sin(a) * edge * 0.963,
        0.5 + h,
      ]
    },
    (u, v, z, i) => {
      const a = (TAU * (i % n)) / n
      const glow = Math.pow(Math.max(0, Math.cos(a - 2.37 - 0.2 * Math.sin(k))), 8)
      return color(profile[Math.floor(i / n)][2]).lerp(ivory, glow * 0.16)
    }
  )
}
export function crownDie(w, crown) {
  const m = new Model(w, 1518, 780, 'Кость над волосами')
  const g = mergeVertices(new RoundedBoxGeometry(1, 1, 1, w.cpu ? 4 : 9, 0.034))
  m.ink(g, bone)
  for (const [i, [rx, ry, dots]] of sides.entries()) {
    const start = m.shapes.length
    dots.forEach(([x, y], j) => pip(m, x, y, 7 * i + j))
    // Fine hairline cracks stop at the rubbed bevel.
    for (let j = 0; j < (w.cpu ? 3 : 7); j++) {
      const a = 3.83 * j + 2.1 * i,
        u = 0.36 * Math.sin(a)
      const d = j % 2 ? 1 : -1
      const len = 0.146 + 0.06 * Math.cos(5 * a)
      const line = Array.from({ length: 7 }, (_, l) => [
        u + 0.022 * Math.sin(l * 0.94 + a) + 0.012 * l,
        d * (0.469 - (l * len) / 6),
        0.5001,
      ])
      m.curl(line, [0.0001, 0.0008, 0.0014, 0.0018, 0.0012, 0.0009, 0.0001], 0x957553, 8, 4)
    }
    placeParts(m, start, [0, 0, 0], [rx, ry, 0])
  }
  const size = 0.344
  // Seat the bottom face on the highest lock. The two mesh densities
  // sample slightly different extrema. The crown cancels the head scale.
  const hair = crown.parent.geometry.attributes.position
  let crest = -Infinity
  for (let i = 0; i < hair.count; i++) crest = Math.max(crest, hair.getY(i))
  const lift = (crest - crown.position.y) / crown.scale.y
  const die = mount(m, crown, [0, size * 0.504 + lift, 0])
  die.rotation.y = -0.744
  die.scale.setScalar(size)
  return die
}
