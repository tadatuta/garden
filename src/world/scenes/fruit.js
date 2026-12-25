import { Model } from '../art.js'
import { color, clamp } from '../../paint.js'

// Behind the blackberry, only the brow, hands and blue rim clear the water.
// Read the blue silhouette as a hollow shell, with its mouth tipped forwards.
export default function (w) {
  const part = (name) => new Model(w, 727, 641, name)
  const m = part('Синяя скорлупа за купальщиками')
  const glaze = (x, y, z) =>
    color(0x072438).lerp(color(0x4787a0), clamp(0.24 + x * 0.005 + y * 0.004 + z * 0.001))
  const shell = m.lathe(
    [0, 0, 0],
    [
      [0, -35],
      [65, -32],
      [77, -17],
      [79, 1],
      [77, 15],
      [71, 31],
      [62, 47],
      [51, 60],
      [40, 68],
      [37, 70],
      [35, 70],
      [33, 68],
      [35, 65],
      [47, 57],
      [58, 44],
      [65, 28],
      [71, 12],
      [72, -5],
      [65, -25],
      [0, -27],
    ],
    glaze,
    64
  )
  const p = shell.attributes.position
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i),
      y = p.getY(i)
    p.setX(i, p.getX(i) * (1 + 0.16 * clamp(y / 68) ** 4))
    p.setY(i, y - 0.55 * z * clamp(y / 70) ** 3)
    p.setZ(i, z * 0.89)
  }
  shell.computeVertexNormals()
  m.wash(shell, [704, 591, 40, 24], 0.48)
  for (let i = 0; i < p.count; i++) {
    const row = i % 20
    if (row >= 8) shell.attributes.art.setZ(i, 0)
    if (row >= 9) {
      const c = row < 12 ? color(0x9ab7ad) : color(0x081820)
      shell.attributes.color.setXYZ(i, c.r, c.g, c.b)
    }
  }
  const skin = (x, y, z) =>
    color(0x805539).lerp(color(0xeed5ac), clamp(0.16 + 0.011 * (y - 36) + z * 0.014 - x * 0.004))
  m.oval([0, 29, 0], [37, 15, 20], skin)
  m.oval([0, 45, 1], [11, 18, 11], skin)
  m.oval([0, 61, 1], [20, 25, 19], skin, [0, -0.11, -0.09], 20)
  m.oval([1, 68, -5], [22, 21, 19], 0x34251e, [], 18)
  for (let j = 0; j < 13; j++) {
    const a = (j - 6) * 0.23
    const y = 78 - 16 * a * a + 1.1 * Math.cos(j * 2.2)
    m.oval(
      [19 * Math.sin(a), y, 15 * Math.cos(a) - 1],
      [4.7, 6.5, 4.3],
      j % 3 ? 0x34261a : 0x503926,
      [0, a, 0.4],
      8
    )
  }
  m.curl(
    [
      [-1, 67, 18],
      [-2, 59, 21],
      [-3, 56, 23],
      [-2, 55, 20],
    ],
    [1.2, 2.1, 2.7, 1.7],
    skin
  )
  for (const d of [-1, 1]) {
    const x = d * 8 - 1
    m.curl(
      [
        [x - 5, 65, 17],
        [x, 67, 18],
        [x + 5, 65, 16],
      ],
      [0.35, 1.1, 0.2],
      0x50331e,
      8,
      5
    )
    m.oval([x, 61, 18], [4.1, 1.7, 1.24], 0xdac6a4, [], 9)
    m.oval([x - 0.8, 60.9, 19], [1.32, 1.52, 0.85], 0x30221c, [], 8)
    m.curl(
      [
        [x - 4, 61, 18],
        [x, 62.6, 19],
        [x + 4, 61, 17.7],
      ],
      [0.3, 0.69, 0.22],
      0x422e21,
      8,
      5
    )
  }
  m.curl(
    [
      [-7, 49, 17],
      [-3, 50, 18.6],
      [2, 49, 17.4],
    ],
    [0.3, 1, 0.3],
    0x8c4936,
    7,
    5
  )
  const hull = m.place(0.011, 0, 0, 0)
  hull.userData.foley = { profile: ['silk', 11, 0.064, 11, 0.79, 'brush'], point: [0, 43, 0] }
  w.animate.push((t) => {
    hull.position.y = 0.022 * Math.sin(1.58 * t)
    hull.rotation.z = 0.021 * Math.sin(1.58 * t - 0.77)
    hull.rotation.x = 0.012 * Math.sin(1.1 * t)
  })
  for (const d of [-1, 1]) {
    const arm = part('Ладонь над краем скорлупы')
    const flesh = (x, y, z) => skin(x + 25 * d, y + 34, z)
    arm.curl(
      [
        [0, 0, 0],
        [d, 20, -1],
        [3 * d, 36, 0],
        [4 * d, 47, 1],
      ],
      [8, 6.6, 4.5, 4.8],
      flesh
    )
    arm.oval([6 * d, 51, 2], [8.6, 11, 4.3], flesh, [0.08, 0, -0.32 * d], 13)
    for (let j = 0; j < 4; j++) {
      const x = (1.8 + j * 4) * d
      const dx = (j * 3.2 - 0.8) * d
      const h = [72, 76, 74, 69][j]
      arm.curl(
        [
          [x, 56, 2],
          [x + dx * 0.55, 63, 2],
          [x + dx, h - 2, 3],
          [x + dx, h, 4],
        ],
        [2.3, 1.94, 1.57, 0.65],
        flesh,
        10,
        6
      )
    }
    arm.curl(
      [
        [2 * d, 48, 3],
        [-3 * d, 53, 5],
        [-8 * d, 58, 7],
        [-10 * d, 61, 7],
      ],
      [3.8, 3, 2, 1],
      flesh,
      10,
      7
    )
    const hand = arm.place()
    hull.add(hand)
    hand.position.set(24 * d, 33, -2)
    w.animate.push((t) => {
      hand.rotation.z = -d * (0.059 + 0.043 * Math.sin(1.51 * t + d))
      hand.rotation.x = 0.042 * Math.sin(1.24 * t + d)
    })
  }
}
