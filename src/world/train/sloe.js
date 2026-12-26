import { BufferAttribute } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind, pivot } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

// A flat lock sweeps back from the parting and coils twice over the ear.
// The last turn slips under the first. Pick out fine strands along the
// actual surface so they follow the twist all the way into the centre.
function coil(m, slot) {
  const path = []
  for (let i = -16; i <= 80; i++) {
    const t = Math.max(0, i / 80)
    const lead = Math.max(0, -i / 16)
    const turn = 2 * TAU * t
    const r = 0.343 - 0.302 * t
    const angle = 1.98 + r * Math.sin(turn) - 1.64 * lead
    const y = 0.297 + r * Math.cos(turn) + 0.112 * lead ** 2
    const arc = Math.sqrt(1 - ((y - 0.14) / 0.963) ** 2)
    const lift = 0.075 + 0.084 * t - 0.112 * lead ** 3 - 0.153 * t ** 16
    const width = 0.089 - 0.071 * lead ** 3 - 0.083 * t ** 10
    path.push([
      -(0.735 + lift) * arc * Math.sin(angle),
      y,
      (0.859 + lift) * arc * Math.cos(angle) - 0.057,
      width,
      0.81 * width,
    ])
  }
  const chestnut = color(0x82512e)
  const honey = color(0xe1ac61)
  const lock = sweep(
    m,
    path,
    (x, y, z, j) =>
      chestnut
        .clone()
        .lerp(honey, 0.39 + 0.29 * Math.cos((TAU * j) / 12) + 0.13 * Math.sin(19 * y - 5 * z)),
    12,
    [-0.26, 0.67, 0.7]
  )
  bind(lock, slot, 2)
  const p = lock.attributes.position
  for (const edge of [10, 0, 1]) {
    const strand = path.map((_, i) => {
      const j = 12 * i + edge
      return [p.getX(j), p.getY(j), p.getZ(j)]
    })
    bind(m.curl(strand, [0.001, 0.008, 0.005, 0.007, 0.001], edge ? 0x996233 : 0xf1cc85, 108, 5), slot, 2)
  }
}

function blackthorn(m) {
  const fork = [-0.917, 0.624, -0.255]
  m.curl(
    [
      [-0.633, 0.214, -0.453],
      [-0.863, 0.319, -0.395],
      fork,
      [-0.926, 0.694, -0.219],
      [-0.907, 0.816, -0.237],
    ],
    [0.031, 0.026, 0.017, 0.001],
    0x523c25,
    21,
    7
  )
  const leaf = [
    [...fork, 0.006, 0.004],
    [-0.909, 0.683, -0.354, 0.051, 0.019],
    [-0.894, 0.756, -0.473, 0.107, 0.034],
    [-0.869, 0.832, -0.605, 0.124, 0.041],
    [-0.841, 0.88, -0.719, 0.086, 0.022],
    [-0.782, 0.907, -0.855, 0.002, 0.001],
  ]
  const blade = sweep(
    m,
    leaf,
    (x, y, z, i) =>
      color([0x99a054, 0x718144, 0x576731, 0x384627, 0x303d29, 0x455732, 0x506938, 0x848e42][i % 8]),
    8,
    [-1, 0, 0]
  )
  const p = blade.attributes.position
  m.curl(
    leaf.map((_, j) => [p.getX(8 * j), p.getY(8 * j), p.getZ(8 * j)]),
    [0.015, 0.009, 0.001],
    0xc5b562,
    19,
    5
  )

  // A blue bloom on the skin of the fruit, rubbed away at the stem.
  const x = -0.994,
    y = 0.366,
    z = -0.033
  m.curl(
    [fork, [-0.968, 0.658, -0.112], [x, 0.61, z], [x, y + 0.112, z]],
    [0.021, 0.013, 0.023],
    0x907335,
    13,
    6
  )
  const indigo = color(0x201c38),
    bloom = color(0x527394),
    light = color(0xe5f2e8)
  rings(
    m,
    17,
    24,
    (j, a) => {
      const t = Math.PI * (j / 16 - 0.5)
      const r = 0.158 * Math.cos(t) * (1 - 0.063 * Math.sin(t))
      return [
        x + r * Math.sin(a),
        y + 0.165 * Math.sin(t) - 0.03 * Math.exp(-((16 - j) ** 2) / 2),
        z + r * Math.cos(a),
      ]
    },
    (u, v, w) => {
      const h = (v - y) / 0.165
      const glint = (u - x + 0.102) ** 2 + (v - y - 0.074) ** 2 + (w - z - 0.09) ** 2
      return indigo
        .clone()
        .lerp(bloom, 0.51 + 0.37 * h - 0.63 * Math.max(0, h) ** 8 + 0.071 * Math.sin(91 * v + 72 * w))
        .lerp(light, 0.92 * Math.exp(-1240 * glint))
    }
  )
  m.oval([x, y - 0.164, z], [0.026, 0.014, 0.027], 0x39222a, [], 9)
}

export function sloe(w, a) {
  const { b } = a
  a.o.name = 'Всадница с тёрном в волосах'
  // A broad oval face, finely arched brows, a short bridge and a
  // rounded jaw. Narrow rib cage, full waist, lean forearms.
  b[27].elements.splice(0, 8, 0.56, 0.12, -0.64, 0.23, 0.34, 0.46, -0.55, -0.39)
  b[30].fromArray([
    0.55, 0.47, 0.36, -0.22, 0.49, -0.63, -0.36, 0.46, 0.11, -0.39, -0.56, 0.65, 0.38, -0.16, -0.56, 0.37,
  ])
  b[31].elements.splice(0, 7, -0.67, 0.37, 0.49, -0.35, -0.44, -0.28, 0.39)
  const [period, call] = a.mount.beast.voiceCue
  a.character = {
    name: a.o.name,
    cue: [period, call + 3.98],
    voice: 'sigh',
    rate: 1.03,
    look: -0.28,
    pitch: -0.38,
    brace: 0.31,
    clutch: 0.46,
    breath: 4.39,
  }
  // She draws one hand towards her collarbone as she answers. Keep
  // the other low, with the knuckles well behind the first rider.
  a.carry = (d, wrist, target) => {
    const [x, y, z] = wrist
    const { glance, braced, lip } = a.character
    if (d > 0) {
      const draw = 0.39 * glance + 1.78 * braced + 0.064 * lip
      pivot(
        target,
        b[2],
        wrist,
        0.06 - 0.91 * draw,
        -0.09 - 0.27 * draw,
        -0.21 * draw,
        0.208 - 0.139 * draw - x,
        0.331 + 0.178 * draw - y,
        0.367 - 0.052 * draw - z
      )
    } else {
      pivot(target, b[1], wrist, 0.37, -0.44, 0.14, -0.236 - x, 0.247 - 0.024 * braced - y, 0.362 - z)
    }
  }
  const m = new Model(w, a.u, a.v, 'Локон с ягодой тёрна')
  const { slot } = a.body.face
  coil(m, slot)
  blackthorn(m)
  assign(m, 0, slot)
  const pin = m.mesh(w.flesh)
  const g = pin.geometry.applyMatrix4(b[28])
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  pin.name = m.name
  pin.onBeforeRender = a.o.onBeforeRender
  a.o.add(pin)
}
