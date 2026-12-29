import { pulse } from '../rig.js'
import { cueCycle, cueOffset, cueSpeed } from '../events.js'
import { seedOf } from '../identity.js'
import { Model } from '../art.js'
import { rings, sweep } from '../sculpt.js'
import { clamp, color, randomSeed } from '../../paint.js'

export default function horizon(w) {
  // The rightmost outcrop (atlas x 343–387) has a pale folded lip.
  // Its hidden return and the roots inside the fold are extrapolated.
  const rock = new Model(w, 366, 184, 'Рог на светлом уступе')
  const rows = [
    [1.4, 0, 1.6, 0, 0],
    [2.2, 0.85, 2.25, 1.63, 1.21],
    [3.6, 1.26, 2.41, 1.76, 1.39],
    [5, 1.03, 2.58, 1.92, 1.46],
    [6.1, 0.46, 2.56, 2.03, 1.55],
    [6.94, -0.11, 2.36, 1.86, 1.35],
    [7.32, -0.32, 2.34, 1.39, 1.16],
    [7.46, -0.45, 2.3, 0.8, 0.6],
    [7.48, -0.48, 2.3, 0, 0],
  ]
  const lip = rings(
    rock,
    rows.length,
    48,
    (i, a) => {
      const [y, x, z, b, d] = rows[i]
      const f = 1 + 0.05 * Math.sin(5 * a + y * 0.4) + 0.024 * Math.cos(13 * a)
      return [x + b * f * Math.sin(a), y, z + d * f * Math.cos(a)]
    },
    (x, y, z) => color(0x16384e).lerp(color(0xadbfaa), 0.086 * y + 0.077 * z - 0.07 * x)
  )
  rock.wash(lip, [345, 121, 42, 48], 0.55)

  // The dark horn (atlas 343–361, 123–137) has a broad heel and a raised rim.
  // Flatten the hidden depth so the painted ridges read as folds in one surface.
  const horn = [
    [-0.25, 5.5, 3.31, 0.13, 0.13],
    [-0.54, 5.64, 3.58, 0.34, 0.29],
    [-0.94, 5.86, 3.84, 0.45, 0.32],
    [-1.58, 6.07, 4.03, 0.38, 0.27],
    [-2.24, 6.45, 4.04, 0.27, 0.2],
    [-2.62, 6.82, 3.93, 0.21, 0.16],
    [-2.83, 7.2, 3.8, 0.17, 0.12],
    [-2.9, 7.47, 3.75, 0, 0],
  ]
  const hornSides = w.cpu ? 12 : 24
  sweep(
    rock,
    horn,
    (_x, y, _z, i) => {
      const a = (2 * Math.PI * (i % hornSides)) / hornSides
      const flank = 0.5 + 0.5 * Math.cos(a - 0.7)
      const flutes = Math.cos(4 * a + 0.42 * (y - 5.5))
      const ridge = Math.max(0, flutes) ** 2
      const rim = clamp((y - 7.02) / 0.45)
      return color(0x102e45)
        .lerp(color(0x426e81), clamp(0.16 + 0.43 * flank + 0.27 * ridge - 0.1 * Math.max(0, -flutes)))
        .lerp(color(0x98afac), rim * (0.52 + 0.3 * flank))
    },
    hornSides
  )
  sweep(
    rock,
    [
      [-1.74, 6.33, 4.13, 0.12, 0.11],
      [-1.51, 6.42, 4.13, 0.085, 0.07],
      [-1.34, 6.51, 4.09, 0.045, 0.035],
      [-1.31, 6.6, 4.06, 0, 0],
    ],
    () => color(0x294f61),
    w.cpu ? 5 : 8
  )
  const ledge = rock.place(1, -0.44)

  const grove = new Model(w, 366, 184, 'Рощица на синей скале')
  const rand = randomSeed(38613)
  const litLeaves = color(0x648881),
    leafTips = color(0xb5bb88)
  const crowns = [
    [-1.64, 2.28, 0.27, 0.083],
    [-0.61, 3.38, -0.62, 0.062],
    [0.5, 3.03, 0.07, 0.091],
    [1.07, 2.11, -0.38, 0.074],
    [-0.38, 1.83, 0.68, 0.054],
  ]
  for (const [x, y, z, bend] of crowns) {
    const first = grove.shapes.length
    const fork = [0.75 * x, 1.13, z * 0.68]
    grove.curl([[x * 0.49, -0.62, z * 0.5], fork, [x, y, z]], [0.135, 0.067, 0.022], 0x233d39, 10)
    for (const k of [-1, 1]) grove.rod(fork, [x + 0.57 * k, y, z], 0.054, 0.016, 0x254742, 6)
    const dye = (u, v, d) =>
      color(0x163947).lerp(litLeaves, clamp(0.3 + 0.37 * (v - y) + 0.16 * (d - z) - 0.19 * (u - x)))
    const canopy = grove.oval([x, y, z], [1.05, 1.04, 0.87], dye, [0, 0, 0.3 * x], 13)
    grove.wash(canopy, [362 + 4 * x, 103 - 4 * y, 14, 16], 0.54)
    for (let i = 0; i < 81; i++) {
      const a = i * 2.4,
        b = 1 - (2 * i + 1) / 81,
        r = Math.sqrt(1 - b * b)
      const u = r * Math.sin(a),
        d = r * Math.cos(a)
      const glint = clamp(0.22 + 0.44 * b + 0.2 * d - 0.23 * u) * (0.55 + 0.45 * Math.cos(2.3 * a))
      grove.oval(
        [x + u, y + b, z + 0.84 * d],
        [rand(0.08, 0.23), rand(0.067, 0.18), 0.143],
        (px, py, pz) => dye(px, py, pz).lerp(leafTips, glint * clamp((py - y - b) * 5 + 0.29)),
        [0, a, 0.3 * u],
        6
      )
    }
    // The shader's gust sweeps through world space. Give each crown its own
    // flex, with the same weight on branch and leaf vertices at each height.
    for (let i = first; i < grove.shapes.length; i++) {
      const { position, wind } = grove.shapes[i].attributes
      for (let j = 0; j < position.count; j++) {
        const height = clamp((position.getY(j) - 0.25) / (y + 0.8))
        wind.setX(j, bend * height * height)
      }
    }
  }
  const tree = grove.place()
  ledge.add(tree)
  tree.position.set(-0.26, 7.23, 2.28)
  // The fixed base lies inside the stone. The two sweeps of the brush
  // reach the canopy at the same time even on slower or faster takes.
  const cue = [21, 5.75],
    pitch = 0.81,
    cueSeed = seedOf('horizon/grove')
  tree.userData.foley = {
    profile: ['brush', 21, 0.094, cue[0], pitch],
    point: [0, 2.53, 0],
    cue,
    cueSeed,
  }
  w.animate.push((t) => {
    const s = cueOffset(t, cue) * pitch * cueSpeed(cueSeed, cueCycle(t, ...cue))
    tree.rotation.z = 0.036 * pulse(s, 0.03, 0.43, 0.49, 0.99) - 0.022 * pulse(s, 0.81, 1.12, 1.18, 1.83)
  })
}
