import { BufferAttribute } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind, pivot } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

// Two plaits start at the off-centre parting and turn up behind the ears.
// The shorter arc has one fewer crossing.
function plaits(m, slot) {
  for (const d of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const strand = Array.from({ length: 61 }, (_, i) => {
        const f = i / 60
        const angle = -0.26 + (0.26 + d * 2.34) * f
        const turn = TAU * ((3.5 + 0.5 * d) * f + j / 3)
        const arc =
          1.03 + 0.48 * Math.sin(f * 2.53) - 0.32 * Math.sin(Math.PI * f * 0.92) + 0.075 * Math.sin(turn)
        const r = 0.052 + 0.033 * Math.sin(turn * 2) - 0.113 * (2 * f - 1) ** 8
        return [
          (0.751 + r) * Math.sin(arc) * Math.sin(angle),
          0.14 + (0.961 + r) * Math.cos(arc),
          (0.862 + r) * Math.sin(arc) * Math.cos(angle) - 0.057,
        ]
      })
      const flax = color([0x996439, 0xb98853, 0xd49c59][j])
      const braid = m.curl(
        strand,
        [0.018, 0.051, 0.06, 0.052, 0.012],
        (x, y, z) => flax.clone().multiplyScalar(0.9 + 0.19 * Math.sin(87 * y + 29 * z)),
        84,
        8
      )
      bind(braid, slot, 2)
    }
    // A blue glass drop in a chased gold hoop.
    m.oval([d * 0.704, -0.213, 0.029], [0.052, 0.044, 0.045], 0xcb8334, [], 10)
    m.ring([d * 0.735, -0.296, 0.053], 0.081, 0.012, 0xe9b65a, [0, d * 1.11, 0], 22)
    m.oval([d * 0.741, -0.33, 0.064], [0.036, 0.059, 0.037], 0x246383, [], 11)
    m.oval([d * 0.765, -0.319, 0.086], [0.01, 0.016, 0.008], 0xbde3cd, [], 7)
  }
}

function wheat(m) {
  const point = (a, r, y) => [r * Math.sin(a), y, r * Math.cos(a) - 0.057]
  // Flax mat under the sheaves, flat to the edge of the bird's footing.
  const profile = [
    [0, 0.794],
    [0.49, 0.83],
    [0.59, 0.87],
    [0.68, 0.936],
    [0.755, 1.013],
    [0.78, 1.091],
    [0.762, 1.159],
    [0.73, 1.19],
  ]
  const umber = color(0x855020),
    flax = color(0xe6bd70)
  rings(
    m,
    profile.length + 10,
    120,
    (j, t) => {
      const [r, y] = profile[j] ?? [0.073 * (17 - j), 1.19]
      return point(t, r, y)
    },
    (x, y, z, i) =>
      umber
        .clone()
        .lerp(flax, 0.37 + 0.23 * Math.cos((i * Math.PI) / 2 + Math.floor(i / 120) * Math.PI))
        .multiplyScalar(0.52 + 1.66 * (y - 0.794))
  )
  // Ten heads of wheat, laid end to end. Pairs of pointed grains
  // alternate along the rib and trail fine awns over the next stem.
  for (let i = 0; i < 10; i++) {
    const a = (TAU * i) / 10
    const p = (t, dy = 0, dr = 0) =>
      point(a + t, 0.781 + 0.019 * Math.sin(5 * t) + dr, 0.968 + 0.153 * t + dy)
    const stem = Array.from({ length: 9 }, (_, k) => p(0.093 * k))
    m.curl(stem, [0.022, 0.019, 0.013, 0.001], 0xcf9336, 14, 6)
    for (let k = 0; k < 6; k++) {
      for (const d of [-1, 1]) {
        const start = 0.065 + 0.075 * k + 0.018 * d
        const head = [0.009, 0.035, 0.039, 0.024, 0.005, 0.001].map((r, j) => {
          const t = j === 5 ? 1.54 : j / 4
          const y = d * t * (0.104 - 0.006 * k)
          return [...p(start + 0.145 * t, y, 0.008 + 0.017 * Math.sin(t * 2.1)), r, r * 0.77]
        })
        const ochre = color(d > 0 ? 0xf2c45f : 0xc58c35)
        sweep(
          m,
          head,
          (x, y, z, j) =>
            ochre
              .clone()
              .multiplyScalar(
                [1.26, 1.11, 0.76, 0.53, 0.56, 0.93][j % 6] * (0.62 + 0.117 * Math.floor(j / 6))
              ),
          6,
          [Math.sin(a + start), 0, Math.cos(a + start)]
        )
      }
    }
    // Each bundle is tied with two turns of madder thread.
    for (const dt of [-0.021, 0.021]) {
      const tie = Array.from({ length: 8 }, (_, j) =>
        point(
          a + dt + 0.014 * j,
          0.594 + 0.017 * j + 0.146 * Math.sin((j * Math.PI) / 7),
          0.884 + 0.042 * j
        )
      )
      m.curl(tie, [0.014, 0.019, 0.014], dt < 0 ? 0x883b27 : 0xb54627, 10, 6)
    }
  }
}

export function lass(w, a) {
  const { b } = a
  a.o.name = 'Всадница с лазурной птицей'
  a.o.rotation.x = 0.031
  // A long bridge, low outer brows, heavy lids and a small pursed mouth.
  // Keep both the height and width of the crown unchanged in the shader.
  b[27].elements.splice(0, 8, 0.39, 0.16, -0.61, 0.29, 0, 0.77, -0.44, -0.23)
  b[30].fromArray([
    0, 0.31, 0.54, 0, -0.88, 0.86, -0.62, 0, -0.13, -0.32, -0.39, 0.64, 0.13, 0.52, -0.51, 0.78,
  ])
  b[31].elements.splice(0, 7, -0.39, 0.28, -0.65, -0.45, -0.08, -0.41, 0.62)
  b[31].elements[13] = 0

  // Her eyes turn up after the bird sings at 2.63. A short sigh follows
  // the buck's first bark, then repeats in time with the bird.
  a.character = {
    name: a.o.name,
    cue: [19.1, 5.17],
    voice: 'sigh',
    rate: 1.16,
    look: -0.68,
    pitch: -0.96,
    brace: 0.38,
    clutch: 0.37,
    breath: 4.73,
  }
  a.carry = (d, wrist, target) => {
    const { glance, lip, braced } = a.character
    const { mount } = a
    const step =
      Math.sin(mount.phase + (mount.rideTime ?? 0) * mount.pace + 0.67 * d) * (mount.gaitWeight ?? 1)
    // Let the near palm rise a little and turn out with the exhalation.
    const lift = d < 0 ? 0.31 * glance + 1.28 * braced + 0.22 * lip : 0
    pivot(
      target,
      b[1],
      wrist,
      0.32 - 0.85 * lift,
      d * (0.49 + 0.21 * lift),
      -0.49 * lift,
      d * (0.259 + 0.069 * lift) - wrist[0],
      0.352 + 0.017 * step + 0.147 * lift - wrist[1],
      0.386 + 0.012 * d - 0.026 * lift - wrist[2]
    )
  }

  const m = new Model(w, a.u, a.v, 'Обруч из пшеничных колосьев')
  const { slot } = a.body.face
  plaits(m, slot)
  wheat(m)
  assign(m, 0, slot)
  const wreath = m.mesh(w.flesh)
  const g = wreath.geometry.applyMatrix4(b[28])
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  wreath.name = m.name
  wreath.onBeforeRender = a.o.onBeforeRender
  a.o.add(wreath)
}
