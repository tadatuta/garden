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
      const grain = 0.065 * Math.cos(5 * a + 0.7 * (y - 5.5)) + 0.04 * Math.cos(8 * a)
      const rim = clamp((y - 7.02) / 0.45)
      const pigment = clamp(0.14 + 0.12 * Math.sin(a) + grain + 0.62 * rim)
      return color(0x102e45).lerp(color(0x87a4a1), pigment)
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
  const crowns = [
    [-1.85, 2.14, 0.27],
    [-0.61, 2.84, -0.62],
    [0.5, 2.65, 0.07],
    [1.21, 1.85, -0.38],
    [-0.38, 1.83, 0.68],
  ]
  for (const [x, y, z] of crowns) {
    const fork = [0.75 * x, 1.13, z * 0.68]
    grove.curl([[x * 0.64, -0.45, z * 0.5], fork, [x, y, z]], [0.135, 0.067, 0.022], 0x233d39, 10)
    for (const k of [-1, 1]) grove.rod(fork, [x + 0.57 * k, y, z], 0.054, 0.016, 0x254742, 6)
    const dye = (u, v, d) =>
      color(0x143944).lerp(color(0x708f85), 0.34 + 0.31 * (v - y) + 0.21 * (d - z) - 0.1 * (u - x))
    const canopy = grove.oval([x, y, z], [1.05, 1.04, 0.87], dye, [0, 0, 0.3 * x], 13)
    grove.wash(canopy, [362 + 4 * x, 103 - 4 * y, 14, 16], 0.54)
    for (let i = 0; i < 39; i++) {
      const a = i * 2.4,
        b = 1 - (2 * i + 1) / 39,
        r = Math.sqrt(1 - b * b)
      const u = r * Math.sin(a),
        d = r * Math.cos(a)
      grove.oval(
        [x + u, y + b, z + 0.84 * d],
        [rand(0.14, 0.31), rand(0.09, 0.21), 0.2],
        dye,
        [0, a, 0.3 * u],
        6
      )
    }
  }
  const tree = grove.place()
  ledge.add(tree)
  tree.position.set(-0.26, 7.23, 2.28)
  tree.userData.foley = { profile: ['brush', 21, 0.094, 21, 0.81, 'silk'], point: [0, 2.15, 0] }
  w.animate.push((t) => {
    tree.rotation.z = 0.018 * Math.sin(1.36 * t) + 0.009 * Math.sin(2.18 * t + 0.8)
    tree.rotation.x = 0.012 * Math.sin(1.72 * t)
  })
}
