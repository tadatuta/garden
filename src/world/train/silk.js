import { BufferAttribute } from 'three'
import { TAU, color } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind } from '../rig.js'
import { rings } from '../sculpt.js'

function cushion(m) {
  // Four soft corners droop beyond the crown. The pike compresses
  // the middle of the upper panel to [0, 1.13, -0.065] in face space.
  const profile = [
    [0, 0.845],
    [0.43, 0.84],
    [0.585, 0.862],
    [0.637, 0.899],
    [0.657, 0.932],
    [0.663, 0.977],
    [0.657, 1.022],
    [0.637, 1.055],
    [0.588, 1.089],
    [0.486, 1.115],
    [0.29, 1.13],
    [0, 1.13],
  ]
  const point = (t, r, y) => {
    const corner = 0.5 - 0.5 * Math.cos(4 * t)
    const fold = Math.sin(24 * t + 6 * y)
    const edge = Math.max(0, (r - 0.29) / 0.373)
    const radius = r + edge * (0.118 * corner + 0.008 * fold)
    return [
      radius * Math.sin(t),
      y - edge * (0.044 * corner + 0.006 * fold),
      1.08 * radius * Math.cos(t) - 0.065,
    ]
  }
  const wine = color(0x562037),
    rose = color(0xc04f5b)
  const n = 96
  rings(
    m,
    profile.length,
    n,
    (j, t) => point(t, ...profile[j]),
    (x, y, z, i) => {
      const t = (TAU * (i % n)) / n
      const glint = Math.cos(24 * t + 6 * y)
      return wine.clone().lerp(rose, 0.3 + 1.49 * (y - 0.87) + 0.19 * glint)
    }
  )
  // The two runs of gold embroidery meet at the ends of each almond.
  // Seed pearls nest between them, like eyes along the hem.
  for (const d of [-1, 1]) {
    const stitch = Array.from({ length: 145 }, (_, i) => {
      const t = (TAU * i) / 144
      const wave = d * Math.sin(6 * t)
      return point(t, 0.669 - 0.012 * wave ** 2, 0.977 + 0.058 * wave)
    })
    m.curl(stitch, [0.015, 0.016, 0.015], d < 0 ? 0xc5893b : 0xeac778, 168, 6)
  }
  for (let i = 0; i < 12; i++) {
    const t = (TAU * (i + 0.5)) / 12
    m.oval(point(t, 0.671, 0.977), [0.032, 0.029, 0.032], 0xf6dfad, [], 9)
  }
}

// A loose coil of tawny hair turns in front of her left ear.
function temple(m, slot) {
  for (let i = 0; i < 3; i++) {
    const lock = [
      [-0.23, 0.806, 0.439],
      [-0.445, 0.645, 0.534],
      [-0.608, 0.446, 0.46],
      [-0.693, 0.227, 0.403],
      [-0.66, 0.058, 0.439],
      [-0.609, 0.03, 0.511],
      [-0.582, 0.116, 0.535],
      [-0.61, 0.163, 0.49],
    ].map(([x, y, z]) => [x - i * 0.037, y + i * 0.028, z - i * 0.058])
    bind(
      m.curl(lock, [0.018, 0.059, 0.047, 0.034, 0.004], [0xb68247, 0x80502c, 0xa46834][i], 36, 8),
      slot,
      2
    )
  }
}

export function silk(w, a) {
  a.o.name = 'Всадница с серебристой щукой'
  const { b } = a
  // Strong shoulders, narrow cheeks, a high bridge and a full lower face.
  // Leave the crown height and tilt neutral under the fish.
  b[27].elements.splice(0, 8, 0.53, 0.18, 0.73, 0.34, -0.32, 0.61, -0.29, -0.47)
  b[30].fromArray([
    -0.36, 0.59, -0.25, 0, 0.46, 0.87, 0.41, 0, -0.18, 0.31, -0.69, 0.58, -0.43, 0.51, -0.63, -0.37,
  ])
  b[31].elements.splice(0, 7, 0.59, -0.41, -0.39, 0.79, -0.18, -0.44, 0.34)
  // The tail flicks at 8.8. She glances up, tightens her grip and sighs.
  a.character = {
    name: a.o.name,
    cue: [17.6, 9.3],
    voice: 'sigh',
    rate: 0.97,
    look: 0.38,
    pitch: -0.56,
    brace: 0.99,
    clutch: 0.9,
    breath: 4.31,
  }
  const m = new Model(w, a.u, a.v, 'Шёлковая подушка с золотым шитьём')
  const { slot } = a.body.face
  temple(m, slot)
  cushion(m)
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
