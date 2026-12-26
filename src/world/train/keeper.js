import { BufferAttribute } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind, pivot } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

// The plaits separate at the hairline. Let one side hang a little lower
// over the ear, then tuck both ends under the loose hair at the nape.
function plaits(m, slot) {
  const steps = m.world.cpu ? 64 : 96
  for (const d of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const path = Array.from({ length: steps + 1 }, (_, i) => {
        const t = i / steps
        const angle = d * (0.019 + 3.083 * t)
        const turn = TAU * (4 * t + k / 3) + 0.37 * d
        const end = (2 * t - 1) ** 8
        const y = 0.602 - 0.798 * t ** 1.64 + d * 0.051 * Math.sin(Math.PI * t)
        const arc = Math.sqrt(1 - Math.max(0, (y - 0.14) / 0.963) ** 2)
        // Three strands share a figure-eight section. At every crossing
        // the outer strand comes over the central one and dives behind it.
        const height = y + 0.093 * Math.cos(turn) * (1 - end)
        const lift = 0.074 + 0.047 * Math.sin(2 * turn) - 0.127 * end
        const width = 0.057 - 0.043 * end
        return [
          (0.756 * arc + lift) * Math.sin(angle),
          height,
          (0.865 * arc + lift) * Math.cos(angle) - 0.057,
          width,
          0.86 * width,
        ]
      })
      const shade = color([0x90603a, 0xb37d47, 0x734529][k])
      const lock = sweep(
        m,
        path,
        (x, y, z, j) => shade.clone().multiplyScalar(0.95 + 0.21 * Math.cos((3 * TAU * j) / 9 + 4 * y)),
        9
      )
      bind(lock, slot, 2)
    }
  }
}

// A pin at the right temple repeats the eye of the peacock's train.
// The enamel sits in a chased gold cup, with one pearl on the lower lip.
function pin(m) {
  const profile = [
    [0, -0.106, 0x634021],
    [0.92, -0.049, 0x884f21],
    [1, -0.023, 0xbe7d2d],
    [0.97, 0, 0xffdc83],
    [0.86, 0.013, 0xdca448],
    [0.8, 0.004, 0x674420],
    [0.76, 0.016, 0x19636b],
    [0.64, 0.028, 0x38ada6],
    [0.5, 0.031, 0x167f95],
    [0.45, 0.038, 0x15426b],
    [0.28, 0.047, 0x142f55],
    [0, 0.052, 0x161b31],
  ]
  const point = (x, y, z) => [-0.786 + 0.54 * x - 0.84 * z, 0.427 + y, 0.447 + 0.84 * x + 0.54 * z]
  m.rod(point(0, -0.03, -0.18), point(0, -0.03, -0.08), 0.014, 0.029, 0xa47538)
  rings(
    m,
    profile.length,
    28,
    (i, t) => {
      const [r, z] = profile[i]
      const y = r * Math.cos(t)
      return point(-0.124 * r * Math.sin(t) * (1 - 0.28 * y), 0.156 * y - 0.033 * (1 - r), z)
    },
    (x, y, z, i) => color(profile[Math.floor(i / 28)][2]).multiplyScalar(0.94 + 1.28 * (y - 0.427))
  )
  m.oval(point(0.029, 0.019, 0.045), [0.013, 0.016, 0.012], 0xe5fff7, [], 8)
  m.oval(point(0, -0.154, 0), [0.041, 0.046, 0.041], 0xedd4a3, [], 11)
  m.oval(point(0.012, -0.13, 0.033), [0.009, 0.01, 0.009], 0xfff9df, [], 7)
}

function wicker(m) {
  const point = (t, r, y) => [r * Math.sin(t), y, r * Math.cos(t) - 0.057]
  // Willow courses flare from the hair to a padded lip. Inside this
  // rim the madder silk is flat all the way out to radius 0.79.
  const rows = [
    [0, 0.784],
    [0.511, 0.809],
    [0.627, 0.841],
    [0.691, 0.882],
    [0.737, 0.926],
    [0.778, 0.969],
    [0.812, 1.013],
    [0.835, 1.053],
    [0.827, 1.077],
    [0.843, 1.098],
    [0.855, 1.131],
    [0.841, 1.164],
    [0.819, 1.185],
    [0.79, 1.19],
  ]
  const osier = color(0x774320),
    light = color(0xeabc69),
    silk = color(0xb7372c)
  const n = 120
  rings(
    m,
    rows.length + 12,
    n,
    (j, t) => {
      const [r, y] = rows[j] ?? [(0.79 * (rows.length + 11 - j)) / 12, 1.19]
      const weave = j > 1 && j < 8 ? 0.016 * Math.cos(30 * t + Math.PI * j) : 0
      return point(t, r + weave, y)
    },
    (x, y, z, i) => {
      const j = Math.floor(i / n)
      if (j >= 9) {
        const tuck = Math.sin((TAU * 15 * i) / n) ** 8
        const pleat = Math.max(0, 1 - Math.abs(j - 11) / 5)
        return silk
          .clone()
          .multiplyScalar(0.58 + 0.084 * Math.min(j - 9, 5) + pleat * (0.2 - 0.44 * tuck))
      }
      const over = Math.cos(Math.PI * (i / 2 + j))
      return osier
        .clone()
        .lerp(light, 0.57 + 0.38 * over)
        .multiplyScalar(0.47 + 1.88 * (y - 0.78))
    }
  )
  // Each stitch crosses the binding cord and disappears into the
  // lower fold, clear of the bird's toes.
  m.ring([0, 1.07, -0.057], 0.837, 0.024, 0x573026, undefined, 90)
  for (let i = 0; i < 15; i++) {
    const a = (TAU * i) / 15
    const stitch = [
      point(a - 0.091, 0.734, 0.949),
      point(a - 0.063, 0.795, 0.981),
      point(a, 0.861, 1.064),
      point(a + 0.064, 0.863, 1.128),
      point(a + 0.073, 0.814, 1.149),
    ]
    m.curl(stitch, [0.011, 0.018, 0.018, 0.009], 0xf1c570, 13, 6)
  }
}

export function keeper(w, a) {
  a.o.name = 'Всадница с павлином'
  const { b } = a
  // An angular jaw, narrow cheeks, a long bridge and close-set eyes.
  // Leave the vertical stretch and cant neutral for the level footrest.
  a.o.rotation.x = -0.078
  b[27].elements.splice(0, 8, 0.17, -0.12, 0.32, -0.19, 0.35, -0.37, -0.28, -0.43)
  b[30].fromArray([
    -0.29, 0.84, -0.57, 0, -0.53, 0.61, 0.74, 0, 0.07, 0.43, -0.67, 0.79, -0.47, 0.62, -0.21, -0.78,
  ])
  b[31].elements.splice(0, 7, 0.34, -0.73, -0.52, 0.58, -0.26, -0.47, 0.42)
  // As the peacock finishes its call she glances up and laughs.
  a.character = {
    name: a.o.name,
    cue: [21, 15.2],
    voice: 'laugh',
    rate: 1.04,
    look: 0.81,
    pitch: -0.91,
    brace: 0.44,
    clutch: 0.38,
    breath: 3.79,
  }
  // One hand swings out over the pool, palm turning up on the answer.
  // The opposite wrist stays low on the outside of the moving neck.
  a.carry = (d, wrist, target) => {
    const [x, y, z] = wrist
    const { glance, braced, lip } = a.character
    const reach = 0.54 * glance + 0.93 * braced + 0.056 * lip
    if (d > 0) {
      pivot(
        target,
        b[2],
        wrist,
        0.36 - 0.5 * reach,
        0.484 + 0.66 * reach,
        -0.07 - 1.19 * reach,
        0.27 + 0.27 * reach - x,
        0.343 + 0.223 * reach - y,
        0.44 + 0.06 * Math.sin(Math.PI * reach) - 0.036 * reach - z
      )
    } else {
      pivot(
        target,
        b[1],
        wrist,
        0.36,
        -0.49,
        0,
        -0.281 - x,
        0.32 - 0.017 * reach - y,
        0.42 - 0.023 * reach - z
      )
    }
  }

  const m = new Model(w, a.u, a.v, 'Плетёный круг с алой подушкой')
  const { slot } = a.body.face
  plaits(m, slot)
  pin(m)
  wicker(m)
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
