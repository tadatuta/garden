import * as T from 'three'
import { Model } from './art.js'
import { base, height, X, Z } from './map.js'
import { terrainY } from './grove.js'
import { person } from './people.js'
import { jay, cue as forkCue } from './redTentJay.js'
import { tentGuest } from './redTentGuests.js'
import { pulse } from './rig.js'
import { cueOffset } from './events.js'

// Drawing within (930,545)–(1045,725) of the atlas, at 1040 px wide.
// The opening ends just below the fine highlight. The depth, reverse
// and the split of the bird's perch behind its feet are reconstructed.
const unit = 0.006
const point = (x, y, z) => [(x - 624) * unit, (1510 - y) * unit, z]
const red = 0xa33121
const outline = [
  // y, left silhouette, two edges of the cut, right silhouette
  [210, 646, 652, 652, 657],
  [216, 639, 651, 651, 663],
  [237, 631, 649, 649, 672],
  [281, 610, 643, 643, 684],
  [346, 583, 637, 637, 703],
  [422, 559, 630, 630, 726],
  [515, 529, 626, 626, 749],
  [615, 497, 621, 621, 774],
  [704, 470, 618, 618, 793],
  [767, 451, 617, 617, 805],
  [818, 438, 622, 622, 815],
  [850, 429, 642, 642, 822],
  [869, 424, 626, 645, 826],
  [900, 417, 604, 651, 832],
  [949, 403, 582, 670, 842],
  [1007, 389, 571, 693, 855],
  [1118, 361, 551, 721, 882],
  [1256, 331, 519, 760, 910],
  [1380, 302, 479, 795, 935],
  [1450, 288, 455, 817, 949],
  [1530, 275, 427, 838, 960],
]

function arch(m) {
  const positions = [],
    colors = [],
    uv = [],
    indices = []
  const cols = m.world.cpu
    ? [0, 0.07, 0.14, 0.35, 0.63, 0.85, 0.96, 1]
    : [0, 0.035, 0.07, 0.1, 0.14, 0.22, 0.35, 0.5, 0.63, 0.75, 0.85, 0.92, 0.96, 0.99, 1]
  const seam = [],
    boundary = new Map()
  const face = (a, b, c, d) => {
    indices.push(a, b, c, a, c, d, d + 1, c + 1, b + 1, d + 1, b + 1, a + 1)
    for (const [i, j] of [
      [a, b],
      [b, c],
      [c, d],
      [d, a],
    ])
      if (!boundary.delete(j + ':' + i)) boundary.set(i + ':' + j, [i, j])
  }
  for (const side of [-1, 1]) {
    let last
    for (const [k, [y, left, l, r, right]] of outline.entries()) {
      const row = cols.map((t, i) => {
        if (!i && side > 0 && l === r) return seam[k]
        const index = positions.length / 3
        if (!i) seam[k] = index
        const x = T.MathUtils.lerp(side < 0 ? l : r, side < 0 ? left : right, t)
        const size = T.MathUtils.smoothstep(y, 206, 681)
        const slit = T.MathUtils.smoothstep(y, 756, 935)
        const depth = 0.05 + 0.37 * size
        const ridge = Math.exp(-((t - 0.14) ** 2) * 180)
        const roll = slit * (0.17 * ridge - 0.115 * Math.exp(-t * 39))
        const centre = 1.12 + 0.31 * size - 0.28 * t * t * size
        const thick = depth * (1 - 0.31 * t * t - 0.17 * Math.pow(t, 15)) + 0.083 * roll
        for (const direction of [1, -1]) {
          const z = centre + direction * thick + roll
          const p = point(x, y, z)
          if (k === outline.length - 1)
            p[1] = terrainY(m.world.ground, X(m.u) + p[0], Z(m.v) + z) - base(m.u, m.v) - 0.083
          positions.push(...p)
          const c = new T.Color(direction > 0 ? 0xad3c1c : 0x762313)
          c.lerp(new T.Color(0x64190d), 0.87 * (1 - T.MathUtils.smoothstep(y, 307, 396)))
          c.multiplyScalar((1 - 0.32 * t * t) * (1 - 0.39 * slit * Math.exp(-t * 22)))
          if (direction > 0) {
            const glint = Math.exp(-((x - 620) ** 2) / 24) * Math.exp(-((y - 745) ** 2) / 17600)
            c.lerp(new T.Color(0xe99471), 0.48 * glint + 0.15 * ridge * slit)
          }
          colors.push(c)
          // A narrow wash stays within the red pigment even at the split.
          uv.push(
            (930 + (x * 115) / 1040 - 432) / 944,
            1 - (545 + (y * 115) / 1040) / 1024,
            direction > 0 && y < 1420 && t < 0.91 && (t > 0.12 || y < 815) ? 0.6 : 0
          )
        }
        return index
      })
      if (last)
        for (let i = 1; i < row.length; i++) {
          if (side > 0) face(last[i - 1], row[i - 1], row[i], last[i])
          else face(last[i], row[i], row[i - 1], last[i - 1])
        }
      last = row
    }
  }
  // Return the surface all the way around the split and under both feet.
  for (const [a, b] of boundary.values()) indices.push(b, a, a + 1, b, a + 1, b + 1)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('art', new T.Float32BufferAttribute(uv, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  m.ink(g, (_x, _y, _z, i) => colors[i])
}

// A cut bough has a dark end face and a fine raised, lighter outer lip.
function bough(m, rows, tint = red) {
  const g = m.curl(
    rows.map(([x, y, z]) => point(x, y, z)),
    rows.map((p) => unit * p[3]),
    tint,
    rows.length * 4,
    14
  )
  const { position: p, normal: n, color: c } = g.attributes
  const { radialSegments: sides, tubularSegments: count } = g.parameters
  const first = count * (sides + 1)
  for (let j = 0; j < p.count; j++) {
    const shade = 0.83 + 0.22 * n.getY(j) - 0.14 * n.getX(j) + 0.15 * n.getZ(j)
    c.setXYZ(j, c.getX(j) * shade, c.getY(j) * shade, c.getZ(j) * shade)
  }
  const edge = [],
    faces = []
  for (let j = 0; j < sides; j++) {
    const q = first + j
    edge.push(p.getX(q), p.getY(q), p.getZ(q))
    if (j > 1) faces.push(0, j, j - 1)
  }
  const cut = new T.BufferGeometry()
  cut.setAttribute('position', new T.Float32BufferAttribute(edge, 3))
  cut.setIndex(faces)
  cut.computeVertexNormals()
  m.ink(cut, 0x812316)
}

function perch(m) {
  bough(m, [
    [508, 612, 1.24, 45],
    [499, 602, 0.59, 34],
    [519, 588, -0.28, 31],
    [524, 586, -0.72, 30],
  ])
  // The two tarsi are 55 cm apart. The support runs under both fans of toes.
  for (const sign of [-1, 1]) {
    const z = -0.72 + sign * 0.277
    bough(m, [
      [524, 586, -0.72, 28],
      [510, 570, z, 22],
      [478, 570, z, 22],
      [422, 570, z, 22],
      [390, 570, z, 22],
      [325, 570, z, 22],
      [247, 560, z, 18],
    ])
  }
  bough(m, [
    [354, 575, -0.46, 22],
    [309, 616, -0.33, 18],
    [258, 680, -0.28, 16],
  ])
  bough(m, [
    [438, 597, 0.16, 18],
    [446, 697, 0.62, 12],
    [489, 828, 1.4, 6],
  ])
}

function fork(m, wall) {
  const twig = new Model(m.world, m.u, m.v, 'Развилка красного шатра')
  bough(twig, [
    [748, 898, 1.61, 36],
    [829, 942, 1.88, 25],
    [920, 965, 1.93, 19],
    [1007, 944, 1.99, 15],
  ])
  bough(twig, [
    [848, 950, 1.87, 23],
    [886, 1003, 1.96, 20],
    [919, 1064, 2.03, 14],
  ])
  bough(twig, [
    [815, 936, 1.85, 13],
    [805, 1022, 1.92, 10],
    [774, 1135, 1.56, 3],
  ])
  const root = point(748, 898, 1.61)
  for (const g of twig.shapes) g.translate(...root.map((v) => -v))
  const o = twig.place()
  o.position.copy(wall.position).add(new T.Vector3(...root))
  const cue = forkCue
  o.userData.foley = {
    key: 'blue/fork',
    profile: ['creak', 6.4, 0.033, cue[0], 1.28],
    cue,
    point: point(829, 942, 1.88).map((v, i) => v - root[i]),
  }
  m.world.animate.push((t) => {
    const s = cueOffset(t, cue, 0.45)
    o.rotation.z = 0.058 * pulse(s, -0.45, 0.16, 0.24, 1.24) - 0.019 * pulse(s, 0.51, 1.23, 1.32, 2.18)
  })
}
export function tent(w) {
  const m = new Model(w, 997, 661, 'Красный шатёр')
  arch(m)
  perch(m)
  bough(m, [
    [610, 290, 1.08, 12],
    [590, 260, 1.07, 1],
  ])
  bough(m, [
    [706, 414, 1.08, 13],
    [747, 371, 1.04, 1],
  ])
  bough(m, [
    [573, 497, 1.45, 18],
    [546, 467, 1.75, 11],
    [513, 433, 1.9, 1],
  ])
  bough(m, [
    [693, 490, 1.28, 36],
    [779, 443, 1.55, 26],
    [854, 408, 1.55, 11],
  ])
  bough(m, [
    [781, 447, 1.54, 22],
    [842, 464, 1.61, 16],
    [912, 430, 1.63, 18],
    [947, 367, 1.7, 11],
  ])
  bough(m, [
    [925, 405, 1.65, 12],
    [951, 418, 1.7, 5],
  ])
  bough(m, [
    [700, 478, 1.54, 13],
    [695, 426, 1.77, 7],
    [679, 382, 1.86, 1],
  ])
  bough(m, [
    [758, 594, 1.19, 16],
    [784, 569, 1.08, 10],
    [820, 541, 1.05, 7],
  ])
  bough(m, [
    [401, 1201, 1.35, 74],
    [350, 1197, 1.47, 64],
    [294, 1165, 1.64, 51],
  ])
  bough(m, [
    [351, 1240, 1.31, 18],
    [286, 1276, 1.38, 9],
  ])
  bough(m, [
    [864, 1264, 1.32, 38],
    [912, 1220, 1.41, 27],
    [945, 1169, 1.52, 11],
  ])
  const wall = m.place()
  fork(m, wall)
  for (const side of [-1, 1]) {
    for (const [x, z, r] of [
      [1.16, 1.52, 0.43],
      [1.64, 1.18, 0.49],
      [1.61, 1.7, 0.39],
      [1.91, 1.16, 0.29],
    ]) {
      w.block(wall.position.x + side * x, wall.position.z + z, r)
    }
  }
  const berry = jay(w)
  // Leave an aisle through both rows after arrange() spreads the shoulders.
  for (let i = 0; i < 11; i++) {
    const o = person(
      w,
      976 + (i % 5) * 11,
      659 - Math.floor(i / 5) * 9,
      1.94,
      w.r(-0.86, 0.86),
      i === 2 || i === 3 || i === 5 || i === 7 ? 'lift' : 'stand',
      i % 3
    )
    tentGuest(o, i, berry, forkCue)
    const { x, z } = o.position
    // The outer guest in the back row turns to leave in roam mode.
    // Leave a stride between his swinging foot and the raised-arm neighbour.
    const dx = [-1.52, -1.07, -1.01, -0.08, 0.53, -1.34, -1.2, -1.01, 0.178, 0.57, -1.01][i]
    const dz = i === 0 ? -0.37 : i === 10 ? -1.57 : i > 7 ? -1.24 : -0.94
    o.position.set(x + dx, height(x + dx, z + dz), z + dz)
    o.actor.bank = w.ground
    // Isolated voice studies have no collision world.
    const block = w.blocks?.[o.actor.collider]
    if (block) {
      block[0] = o.position.x
      block[1] = o.position.z
    }
  }
}
