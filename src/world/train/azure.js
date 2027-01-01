import { CatmullRomCurve3, Group, Matrix4, Vector3, MathUtils } from 'three'
import { color, mix } from '../../paint.js'
import { Model } from '../art.js'
import { person } from '../people.js'
import { rings } from '../sculpt.js'
import { indigo } from './indigo.js'
import { prow } from './prow.js'
import { lapis } from './lapis.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const ink = color(0x03172a),
  azurite = color(0x17547b),
  light = color(0x59a3b8),
  pearl = color(0xe7e4c8)
const height = 2.263

// The stem follows the front rider’s hand as the pelvis settles into the bowl.
const prowHeight = -0.015
const gripX = 0.08 + 1.05 * (0.476 * Math.cos(0.24) - 0.216 * Math.sin(0.24))
const gripY = prowHeight + 1.05 * (0.216 * Math.cos(0.24) + 0.476 * Math.sin(0.24))
const gripZ = 0.54 + 0.245 * 1.05
// X, upper silhouette, half width. The lips separate at the narrow end.
const shell = new CatmullRomCurve3(
  [
    [-0.944, 0.357, 0.001],
    [-0.906, 0.598, 0.31],
    [-0.802, 0.834, 0.581],
    [-0.626, 0.964, 0.733],
    [-0.483, 0.913, 0.821],
    [-0.387, 0.658, 0.861],
    [-0.275, 0.436, 0.873],
    [0.011, 0.176, 0.858],
    [0.215, 0.175, 0.84],
    [0.389, 0.252, 0.817],
    [gripX, gripY, gripZ],
    [0.637, 0.401, 0.801],
    [0.733, 0.432, 0.804],
  ].map((v) => new Vector3(...v))
)

function wall(t, f, depth) {
  const { x, y, z } = shell.getPoint(t)
  const u = Math.abs(f)
  const back = 1 - ease(t, 0.06, 0.24)
  const end = ease(t, 0.788, 1)
  const rim = ease(u, 0.81 - 0.16 * back, 1)
  const seat = 0.029 - 0.187 * ease(f, 0.082, 0.513) + 0.011 * ease(-f, 0.125, 0.575)
  const crest = (0.124 * bell((x + 0.441) / 0.163) + 0.052 * bell((x - 0.414) / 0.157)) * bell(f / 0.263)
  const floor = seat - 0.018 + 0.039 * ease(x, 0.07, 0.505) + crest
  const lift = ease(t, 0.676, 1)
  const surface = mix(mix(floor, 0.187 + 0.024 * rim, lift), y, back)
  const blade = ease(-f, 0.646, 1) * ease(t, 0.586, 1) ** 1.62
  const notch = 0.084 * bell((x - gripX) / 0.087) * ease(f, 0.75, 1)
  const edge = mix(y, 0.235, end) + 0.916 * blade - notch
  const arc = mix(surface, edge, rim)

  const shellDepth = 0.094 + 0.13 * (1 - u * u) + 0.255 * bell((x - 0.013) / 0.221) * bell(f / 0.329)
  const round = 0.159 * (x + 0.03) ** 2 + 0.067 * ease(u, 0.71, 0.966)
  const thick = Math.max(0.027, shellDepth - round) * ease(t, 0, 0.142) * (1 - end)
  const flick = 0.014 * Math.cos(x * 21 + arc * 4) * Math.sin(Math.PI * rim)
  const wide = f * z + f * flick - 0.068 * ease(f, 0.77, 1) * bell((x - gripX) / 0.104)
  const tip = -0.166 * ease(t, 0.906, 1) * blade + 0.069 * blade
  return [
    x + tip - 0.151 * end * (1 - u * u),
    arc - thick * depth * (1 - 0.92 * rim) + 0.174 * end * rim,
    wide + 0.031 * depth * f * rim * (1 - end) * ease(t, 0, 0.162),
  ]
}
function ornament(m, d) {
  const blue = 0x031b31
  const fall = (t, f) => wall(t, d * f, 1)
  // Raised stripes run down from the stalk. Each one carries a row
  // of hooked black marks separated by tiny cool lead-white dots.
  for (let strip = 0; strip < 4; strip++) {
    const pt = (u, off = 0) => {
      const left = [0.095, 0.236, 0.398, 0.807][strip]
      const t = 0.317 + (left - 0.317) * u ** 1.31 + 0.044 * strip * u * (1 - u) + off
      const f = 1 - (strip === 3 ? 0.221 : 0.285) * u
      const p = fall(t, f)
      p[2] += 0.005 * d
      return p
    }
    const length = strip === 3 ? 11 : 8
    const path = Array.from({ length: 48 }, (_, i) => pt(i / 47))
    m.curl(
      path,
      [0.006, 0.009, 0.011, 0.007, 0.002],
      (x, y, z) => ink.clone().lerp(azurite, 0.3 + 0.2 * Math.sin(y * 18)),
      54,
      7
    )
    for (let i = 1; i < length; i++) {
      const a = (i + 0.16) / length
      const width = (0.013 + 0.017 * Math.sin(Math.PI * a)) * (strip === 3 ? 1.35 : 1)
      for (const sign of [-1, 1]) {
        const arm = Array.from({ length: 7 }, (_, k) => {
          const u = k / 6
          const v = pt(a + 0.085 * u, sign * width * Math.sqrt(u))
          v[2] += 0.009 * d
          return v
        })
        m.curl(arm, [0.018, 0.015, 0.01, 0.001], blue, 6, 5)
      }
      const pin = pt(a + 0.048)
      pin[2] += 0.009 * d
      const r = 0.011 + 0.004 * Math.sin(i * 4.1)
      m.oval(pin, [r, r * 0.97, r * 0.73], pearl, [], 6)
    }
  }
}

function fruit(w) {
  const m = new Model(w, 1070, 519, 'Синяя оболочка с белыми точками')
  const rows = w.cpu ? 75 : 133,
    n = w.cpu ? 40 : 72,
    sides = 2 * (n + 1)
  rings(
    m,
    rows,
    sides,
    (i, q) => {
      // Rings run from the upper surface round the edge and back through
      // the darker outside. Each seat is moulded into the inner surface.
      const j = Math.round((q * sides) / (Math.PI * 2))
      const out = j > n
      return wall(i / (rows - 1), (2 * (out ? sides - 1 - j : j)) / n - 1, out ? 1 : 0)
    },
    (x, y, z, k) => {
      const t = Math.floor(k / sides) / (rows - 1)
      const j = k % sides
      const out = j > n
      const f = (2 * (out ? sides - 1 - j : j)) / n - 1
      const crown = bell((x + 0.31) / 0.44) * ease(y, 0.013, 0.832)
      const flute = Math.cos(26 * x + 4 * y + 0.4 * Math.sin(8 * y))
      const stroke = 0.05 * Math.sin(67 * x + 34 * y + 41 * z + flute)
      const value = 0.374 + 0.36 * y + 0.67 * crown + 0.207 * flute + stroke
      return out
        ? azurite
            .clone()
            .lerp(light, Math.max(0, value - 0.332))
            .lerp(ink, 0.6 * (1 - ease(value, -0.32, 0.58)))
        : ink.clone().lerp(azurite, 0.425 + 0.133 * f + stroke + 0.138 * t)
    }
  )
  const edge = (t, d) => wall(t, d, 0.54)
  for (const d of [-1, 1]) {
    ornament(m, d)
    const rim = Array.from({ length: 48 }, (_, i) => edge(i / 47, d))
    m.curl(
      rim,
      [0.019, 0.024, 0.018, 0.015, 0.006],
      (x, y, z) => azurite.clone().lerp(light, 0.2 + 0.31 * y + 0.13 * Math.sin(36 * x + 9 * y)),
      94,
      8
    )
  }
  // The blue tendril grows from the swollen back, above the scallops.
  m.curl(
    [
      wall(0.306, 0.973, 0.46),
      wall(0.306, 1, 0.51),
      [-0.646, 1.03, 0.575],
      [-0.669, 1.222, 0.577],
      [-0.731, 1.289, 0.58],
      [-0.879, 1.333, 0.572],
      [-0.969, 1.28, 0.558],
      [-0.978, 1.209, 0.561],
      [-0.92, 1.187, 0.572],
      [-0.885, 1.221, 0.587],
    ],
    [0.082, 0.053, 0.043, 0.021, 0.009, 0.002],
    (x, y, z, k) => ink.clone().lerp(azurite, 0.711 + 0.26 * Math.cos((k * 2 * Math.PI) / 13)),
    56,
    13
  )
  m.curl(
    [
      [-0.677, 1.18, 0.576],
      [-0.571, 1.168, 0.59],
      [-0.532, 1.197, 0.598],
      [-0.561, 1.224, 0.595],
    ],
    [0.042, 0.029, 0.023, 0.009],
    0x124360,
    20,
    9
  )
  // A narrow curling tip threads the fingers of the near hand.
  m.curl(
    [
      edge(0.789, 1),
      [gripX - 0.116, gripY - 0.086, gripZ + 0.021],
      [gripX - 0.047, gripY - 0.027, gripZ],
      [gripX, gripY, gripZ],
      [gripX + 0.078, gripY + 0.046, gripZ + 0.005],
      [gripX + 0.159, gripY + 0.043, gripZ + 0.009],
    ],
    [0.036, 0.032, 0.018, 0.014, 0.019, 0.002],
    0x174966,
    32,
    11
  )
  const o = m.place(1, 0, 0, 0)
  o.position.set(0, 0, 0)
  return o
}

export function pod(w, mount, group) {
  const cradle = new Group()
  group.add(cradle)
  const body = fruit(w)
  cradle.add(body)
  function passenger(style, k, x, y, z, angle, additional = false) {
    const o = person(w, 913, 450, 1.05, Math.PI / 2, 'sit', k, 0, -angle, 0, false, additional)
    o.scale.setScalar(1.05)
    const a = o.actor
    a.trackMount = true
    style(w, a)
    o.position
      .set(x, y, z)
      .sub(new Vector3(0, o.scale.y * a.body.pelvis, 0).applyQuaternion(o.quaternion))
    cradle.add(o)
  }
  // Fit each pelvis to the curved inner wall through the breathing cycle.
  passenger(prow, 0, 0.08, prowHeight, 0.54, 0.24)
  passenger(lapis, 1, 0, 0.172, -0.012, 0.19, true)
  passenger(indigo, 3, -0.068, 0.182, -0.554, 0.31, true)
  const beast = mount.actor.beast
  beast.bounds = [
    [-0.53, 0.586, 0.39, 3.59],
    [-0.53, -0.586, 0.39, 3.59],
    [0.18, 0.594, 0.412, 3.48],
    [0.18, -0.594, 0.412, 3.57],
    [0.773, 0.54, 0.293, 3.26],
    [0.773, -0.535, 0.318, 3.52],
  ]
  const rest = new Matrix4().makeTranslation(0, height, 0)
  const frame = new Matrix4()
  const move = () => {
    frame.multiplyMatrices(mount.actor.b[1], rest)
    frame.decompose(cradle.position, cradle.quaternion, cradle.scale)
    cradle.updateWorldMatrix(false, true)
  }
  move()
  return move
}
