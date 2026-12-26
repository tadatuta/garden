import { BufferAttribute } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { bind, pivot } from '../rig.js'
import { sweep } from '../sculpt.js'

function rush(w, a) {
  const m = new Model(w, a.u, a.v, 'Камышинка за ухом')
  const { slot } = a.body.face
  // A rope of two locks turns back into the short curls above the ear.
  // Tag both strands as hair so the highlights follow the temple dye.
  for (const d of [-1, 1]) {
    const path = Array.from({ length: 55 }, (_, i) => {
      const t = i / 54,
        turn = TAU * 5 * t
      const angle = 0.29 + 1.61 * t
      const arc = 1.1 + 0.34 * t - 0.32 * Math.sin(Math.PI * t) + d * 0.043 * Math.cos(turn)
      const rise = 0.058 + d * 0.036 * Math.sin(turn) - 0.124 * (2 * t - 1) ** 8
      return [
        -(0.754 + rise) * Math.sin(arc) * Math.sin(angle),
        0.14 + (0.963 + rise) * Math.cos(arc),
        (0.86 + rise) * Math.sin(arc) * Math.cos(angle) - 0.057,
      ]
    })
    const lock = m.curl(path, [0.021, 0.055, 0.059, 0.05, 0.013], d < 0 ? 0x35251f : 0x54392a, 76, 8)
    bind(lock, slot, 2)
  }

  // A single bent rush catches in the twist. The leaf folds along
  // a pale rib, below the ochre seed head and its fine bare spike.
  const knot = [-0.79, 0.347, -0.296]
  const stalk = [
    [-0.65, 0.124, -0.111],
    knot,
    [-0.8, 0.57, -0.567],
    [-0.762, 0.703, -0.793],
    [-0.63, 1.01, -1.283],
  ]
  m.curl(stalk, [0.022, 0.018, 0.014, 0.002], 0xc09a50, 29, 6)
  const rust = color(0x733822),
    ochre = color(0xe69846)
  m.curl(
    [stalk[3], [-0.72, 0.82, -0.975], [-0.661, 0.947, -1.185]],
    [0.015, 0.056, 0.064, 0.058, 0.045, 0.008],
    (x, y, z) =>
      rust.clone().lerp(ochre, 0.42 + 0.21 * Math.sin(z * 157 + x * 62) + 0.16 * Math.cos(y * 231)),
    32,
    9
  )
  const blade = [
    [...knot, 0.009, 0.004],
    [-0.84, 0.48, -0.502, 0.058, 0.02],
    [-0.858, 0.561, -0.753, 0.084, 0.024],
    [-0.79, 0.61, -1.027, 0.062, 0.016],
    [-0.71, 0.594, -1.251, 0.032, 0.009],
    [-0.59, 0.514, -1.417, 0.001, 0.001],
  ]
  sweep(
    m,
    blade,
    (x, y, z, i) =>
      color([0xb2ad55, 0x91963d, 0x9b993f, 0x4e642d, 0x3e532f, 0x364e32, 0x516731, 0x758038][i % 8]),
    8,
    [-1, 0, 0]
  )
  m.curl(
    blade.map(([x, y, z, , r]) => [x - r, y, z]),
    [0.009, 0.007, 0.001],
    0xd4bb67,
    22,
    5
  )
  m.oval(knot, [0.054, 0.071, 0.06], 0xbf8030, [], 12)
  m.oval([-0.832, 0.371, -0.271], [0.016, 0.02, 0.016], 0xffedb5, [], 8)

  for (const g of m.shapes) if (!g.hasAttribute('joints')) bind(g, slot)
  const sprig = m.mesh(w.flesh)
  const g = sprig.geometry.applyMatrix4(a.b[28])
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  sprig.name = m.name
  sprig.onBeforeRender = a.o.onBeforeRender
  a.o.add(sprig)
}

export function reed(w, a) {
  const { b } = a
  a.o.name = 'Всадник с камышинкой за ухом'
  // Sit tall behind the backward sweep of the antlers.
  a.o.rotation.x = 0.073
  // Deep chest and lean waist, high cheeks tapering to a long chin,
  // an arched brow and the first shadow of a beard.
  b[27].elements.splice(0, 8, 0.35, 0.18, 0.54, -0.29, -0.17, -0.48, 0.27, 0)
  b[30].fromArray([
    -0.48, -0.59, 0.78, 0.57, 0.62, 0.46, -0.13, 0.53, -0.21, 0.16, -0.7, 0.79, -0.37, -0.45, -0.72, 0.48,
  ])
  b[31].elements.splice(0, 7, 0.84, -0.62, -0.89, 0.56, 0.45, -0.18, 0.53)
  b[31].elements[13] = 1
  // The stag calls first. He answers after the long second crest.
  const [period, call] = a.mount.beast.voiceCue
  a.character = {
    name: a.o.name,
    cue: [period, call + 3.64],
    voice: 'chuckle',
    rate: 1.04,
    look: -1.26,
    pitch: 0.51,
    brace: 0.54,
    clutch: 0.64,
    breath: 3.46,
  }
  // Turn to the outer file. The near fist rises to his collarbone
  // with the chuckle. The far hand stays low, outside the neck.
  a.carry = (d, wrist, target) => {
    const [x, y, z] = wrist
    const role = a.character
    const draw = 0.39 * role.glance + role.braced + 0.09 * role.lip
    if (d < 0) {
      pivot(
        target,
        b[2],
        wrist,
        -0.41 - draw,
        -0.08,
        0.14 * draw,
        -0.198 + 0.038 * draw - x,
        0.368 + 0.177 * draw - y,
        0.403 - 0.093 * draw - z
      )
    } else {
      pivot(
        target,
        b[1],
        wrist,
        0.636,
        0.69,
        -0.09,
        0.301 - x,
        0.247 - 0.023 * draw - y,
        0.445 - 0.029 * draw - z
      )
    }
  }
  rush(w, a)
}
