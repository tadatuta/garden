import { BufferAttribute } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { bind } from '../rig.js'
import { rings } from '../sculpt.js'

function perch(w, a) {
  const m = new Model(w, a.u, a.v, 'Плетёнка с рябиной')
  const { slot } = a.body.face
  // Follow the swept hair from the offset parting to just behind the ear.
  // Three locks cross in a figure eight. The middle one catches the light.
  for (let k = 0; k < 3; k++) {
    const path = Array.from({ length: 65 }, (_, i) => {
      const t = i / 64
      const turn = TAU * (4 * t + k / 3)
      const angle = -0.26 + 2.43 * t
      const arc = 0.87 + 0.77 * t + 0.06 * Math.sin(turn)
      const lift = 0.041 + 0.036 * Math.sin(2 * turn) - 0.107 * (2 * t - 1) ** 8
      return [
        (0.74 + lift) * Math.sin(arc) * Math.sin(angle),
        0.14 + (0.966 + lift) * Math.cos(arc),
        (0.87 + lift) * Math.sin(arc) * Math.cos(angle) - 0.057,
      ]
    })
    const dye = color([0x99672e, 0xe2b362, 0xbf8541][k])
    const lock = m.curl(
      path,
      [0.018, 0.054, 0.057, 0.047, 0.016],
      (x, y, z) => dye.clone().multiplyScalar(0.94 + 0.19 * Math.cos(58 * y + 15 * z)),
      88,
      8
    )
    // Joint 2 in the second channel marks hair for the portrait shader.
    bind(lock, slot, 2)
  }

  // The flared willow base sits down around the crown. Keep the centre
  // flat under both feet at [0, 1.19, -0.057] in units of face.h.
  const base = [
    [0, 0.81],
    [0.421, 0.844],
    [0.565, 0.918],
    [0.63, 0.976],
    [0.693, 1.031],
    [0.738, 1.09],
    [0.754, 1.147],
    [0.719, 1.181],
    [0.686, 1.19],
  ]
  const straw = color(0xe3bc70)
  const shadow = color(0x84532a)
  const n = 96
  rings(
    m,
    base.length + 12,
    n,
    (j, angle) => {
      const [r, y] = base[j] ?? [(0.686 * (20 - j)) / 12, 1.19]
      const weave = j > 0 && j < 8 ? 0.013 * Math.sin(24 * angle + Math.PI * j) : 0
      return [(r + weave) * Math.sin(angle), y, (r + weave) * Math.cos(angle) - 0.057]
    },
    (x, y, z, i) => {
      const j = Math.floor(i / n)
      const over = Math.cos(Math.PI * (i / 2 + j))
      return shadow
        .clone()
        .lerp(straw, 0.56 + 0.33 * over)
        .multiplyScalar(0.54 + 1.21 * (y - 0.81))
    }
  )
  // A doubled blue thread binds the rim, with a rowan sprig tucked under it.
  for (const d of [-1, 1]) {
    const thread = Array.from({ length: 97 }, (_, i) => {
      const t = (TAU * i) / 96
      const r = 0.752 + d * 0.017 * Math.cos(12 * t)
      return [r * Math.sin(t), 1.113 + d * 0.024 * Math.sin(12 * t), r * Math.cos(t) - 0.057]
    })
    m.curl(thread, [0.021, 0.019, 0.021], d < 0 ? 0x2c5153 : 0x67938b, 128, 6)
  }
  const stem = [0.569, 1.101, 0.421]
  const fruit = [
    [0.608, 0.915, 0.418],
    [0.514, 0.866, 0.548],
    [0.656, 0.8, 0.512],
  ]
  for (const [i, p] of fruit.entries()) {
    const [x, y, z] = p
    m.curl([stem, [x, 1.026, z], p], [0.022, 0.013, 0.017], 0x595428, 8, 5)
    m.oval(p, [0.09, 0.094, 0.087], [0xa23021, 0xd74824, 0xb12214][i], [], 12)
    m.oval([x + 0.045, y + 0.052, z + 0.053], [0.014, 0.017, 0.014], 0xffdaa4, [], 7)
  }

  for (const g of m.shapes) if (!g.hasAttribute('joints')) bind(g, slot)
  const basket = m.mesh(w.flesh)
  const g = basket.geometry.applyMatrix4(a.b[28])
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  basket.name = m.name
  basket.onBeforeRender = a.o.onBeforeRender
  a.o.add(basket)
}

export function fowler(w, a) {
  a.o.name = 'Всадница с белой птицей'
  const { b } = a
  // High cheeks, a fine chin, wide-set eyes and long honey-brown waves.
  // Keep both vertical shape weights neutral so the perch remains level.
  b[27].elements.splice(0, 8, 0.48, -0.18, 0.27, 0.49, -0.14, -0.46, 0.32, -0.38)
  b[30].fromArray([
    0.13, -0.54, 0.67, 0, 0.74, 0.28, 0.48, 0, -0.44, -0.36, -0.63, 0.69, -0.38, 0.57, -0.52, 0.74,
  ])
  b[31].elements.splice(0, 7, 0.56, -0.31, -0.49, 0.35, -0.48, -0.36, 0.64)
  // Glance up just before the call, blink and answer with a little laugh.
  a.character = {
    name: a.o.name,
    cue: [18.4, 7.6],
    voice: 'laugh',
    rate: 0.97,
    look: 0.38,
    pitch: -1.07,
    brace: 0.57,
    clutch: 0.71,
    breath: 4.13,
  }
  perch(w, a)
}
