import { PlaneGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, fb } from '../../paint.js'
import { Model } from '../art.js'
import { mount, accents } from '../chorus.js'
import { placeParts } from '../sculpt.js'

// This is a second, much smaller board held up behind the overturned
// table. Six marks on each side, in opposite order. There are no men
// on the points. The two outside dice balance on the raised frame.
const ochre = color(0xb4772d)
function wood(x, y, z) {
  const u = z + 0.008 * Math.cos(5 * x + z * 9) + 0.002 * fb(4 * x, 6 * z)
  const ring = Math.sin(276 * u + 115 * y + 1.8 * fb(10 * x, 22 * u))
  return ochre.clone().multiplyScalar(0.79 + 0.096 * ring + 0.26 * fb(x * 8, u * 148) + y * 4)
}

function field(m) {
  const n = m.world.cpu ? 32 : 82
  m.ink(
    new PlaneGeometry(1.019, 0.706, n, n).rotateX(-Math.PI / 2).translate(0, 0.0263, 0),
    (x, y, z) => {
      const edge = Math.min(0.5095 - Math.abs(x), 0.353 - Math.abs(z))
      return wood(x, y, z).multiplyScalar(1 - 0.44 * Math.exp(-edge * 140))
    }
  )
  for (const side of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const isRed = (j % 2 === 0) === side < 0
      const pigment = color(isRed ? 0xa9401a : 0x201516)
      const z = -0.272 + j * 0.108 + 0.003 * Math.sin(j * 43 + side)
      const g = new PlaneGeometry(1, 1, n / 2, 8).rotateX(-Math.PI / 2)
      const p = g.attributes.position
      for (let k = 0; k < p.count; k++) {
        const f = p.getX(k) + 0.5,
          a = p.getZ(k)
        const width = (0.075 - 0.054 * f) * (0.975 + 0.045 * Math.sin(4 * f + j))
        p.setXYZ(
          k,
          side * (0.509 - (0.327 + 0.012 * Math.cos(j)) * f),
          0.0268,
          z + a * width + 0.004 * Math.sin(7 * f + side * j)
        )
      }
      m.ink(g, (x, y, v) => pigment.clone().lerp(wood(x, y, v), 0.04 + 0.105 * fb(x * 19, v * 85)))
    }
    m.curl(
      Array.from({ length: 10 }, (_, j) => [
        side * (0.179 + 0.005 * Math.cos(0.82 * j)),
        0.02695,
        -0.33 + j * 0.072,
      ]),
      [0.001, 0.0014, 0.001],
      0x62310f,
      14,
      5
    )
  }
}

const pairs = [
  [-0.26, 0.24],
  [0.26, -0.24],
]
const pips = [[], [[0, 0]], pairs, [...pairs, [0, 0]], [...pairs, [0.26, 0.24], [-0.26, -0.24]]]
function smallDie(w, parent, at, angle, faces, beats, key) {
  const m = new Model(w, 1463, 836, 'Кость на поднятой доске')
  const size = 0.055
  m.ink(mergeVertices(new RoundedBoxGeometry(1, 1, 1, 2, 0.062)), (x, y, z) =>
    color(0xffedc6).multiplyScalar(0.887 + 0.12 * fb(x * 9 + y * 2, 15 * z))
  )
  const turn = Math.PI / 2
  const directions = [
    [0, 0],
    [0, turn],
    [-turn, 0],
    [0, 2 * turn],
    [0, -turn],
    [turn, 0],
  ]
  for (const [j, [rx, ry]] of directions.entries()) {
    const first = m.shapes.length
    const face = faces[j] ?? 0
    const marks =
      face < 5
        ? pips[face]
        : [
            ...pips[4],
            ...(face === 5
              ? pips[1]
              : [
                  [0.26, 0],
                  [-0.26, 0],
                ]),
          ]
    for (const [x, y] of marks) {
      m.oval([x, y, 0.496], [0.105, 0.101, 0.01], 0x381e13, [], 12)
      if (!w.cpu) m.oval([x - 0.009, y + 0.013, 0.502], [0.076, 0.074, 0.007], 0x100d10, [], 12)
    }
    placeParts(m, first, [0, 0, 0], [rx, ry, 0])
  }
  const die = mount(m, parent, at)
  die.scale.setScalar(size)
  // Tilt about a bottom edge, keeping that edge planted. The weight
  // comes back down first, followed by a much smaller counter-rock.
  const swing = (time) => {
    const t = ((time % 21) + 21) % 21
    let a = 0
    for (const hit of beats) {
      const d = t - hit
      if (d > -0.16 && d < 0) a = 0.146 * Math.sin(((d + 0.16) * Math.PI) / 0.16) ** 2
      if (d > 0 && d < 0.078) a = -0.058 * Math.sin((d * Math.PI) / 0.078) ** 2
    }
    const r = size * 0.5,
      s = Math.sin(a),
      c = Math.cos(a)
    const dx = r * (Math.sign(a) * (c - 1) - s)
    die.rotation.set(0, angle, a, 'YXZ')
    die.position.set(
      at[0] + dx * Math.cos(angle),
      at[1] + r * (c + Math.abs(s)) + 0.00054,
      at[2] - dx * Math.sin(angle)
    )
  }
  swing(0)
  w.animate.push(swing, accents(w, key, die, 21, beats, [0, -0.5, 0]))
  return die
}

export function tables(w, root) {
  const m = new Model(w, 1463, 837, 'Доска над клювом')
  const rail = (size, at, paint) => {
    const box = mergeVertices(new RoundedBoxGeometry(...size, w.cpu ? 2 : 5, 0.0027))
    m.ink(box.translate(...at), paint)
  }
  rail([1.17, 0.066, 0.85], [0, -0.007, 0], wood)
  for (const d of [-1, 1]) {
    rail([1.17, 0.015, 0.072], [0, 0.0325, 0.389 * d], wood)
    rail([0.076, 0.015, 0.706], [0.547 * d, 0.0325, 0], (x, y, z) => wood(z, y, x))
    // Inlaid pale fillet on the two inner lips, oxidized pinheads
    // and a pair of recessed battens let into the back.
    m.curl(
      [
        [-0.505, 0.034, 0.353 * d],
        [0, 0.035, 0.353 * d],
        [0.505, 0.034, 0.353 * d],
      ],
      [0.0014, 0.0019, 0.0014],
      0xf7d792,
      14,
      5
    )
    for (const x of [-0.554, 0.554]) {
      m.oval([x, 0.0401, 0.394 * d], [0.005, 0.0006, 0.005], 0x563612, [], 10)
      m.oval([x - 0.0008, 0.0404, 0.394 * d], [0.003, 0.0005, 0.003], 0xc38c51, [], 10)
    }
    for (const x of [0.274, 0.343])
      m.curl(
        [
          [d * x, -0.0401, -0.36],
          [d * x, -0.0401, 0],
          [d * x, -0.0401, 0.36],
        ],
        [0.00042, 0.00096, 0.00042],
        0x603819,
        5,
        4
      )
  }
  field(m)
  const board = mount(m, root, [-1.965, 2.355, -1.055])
  const dice = [
    smallDie(w, board, [-0.547, 0.04, -0.041], -0.153, [1, 3, 2, 6, 4, 5], [1.427, 12.987], 'lip'),
    smallDie(w, board, [-0.198, 0.04, -0.389], -0.231, [2, 1, 3, 5, 6, 4], [6.415], 'heel'),
    smallDie(
      w,
      board,
      [0.006, 0.0263, 0.171],
      -0.43,
      [3, 1, 2, 4, 6, 5],
      [1.318, 6.294, 12.909, 16.318],
      'bed'
    ),
  ]
  return { board, dice }
}
