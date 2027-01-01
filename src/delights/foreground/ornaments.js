import * as T from 'three'
import { Forms } from '../../forms.js'
import { color, TAU } from '../../paint.js'
import { attach, palm } from './fruit.js'
const v = (...p) => new T.Vector3(...p)
export function mallard(boy) {
  const m = new Forms(),
    bronze = 0x514331,
    wing = 0x312f22,
    umber = 0x121514
  // The blue fruit's lip frames an offering between bill and mouth.
  m.oval([0.059, 0.063, 0], [0.091, 0.085, 0.083], 0xbb3619, [], 17)
  m.oval([0.034, 0.089, 0.074], [0.016, 0.027, 0.011], 0xfec584)
  m.curl(
    [
      [0.083, 0.127, 0],
      [0.24, 0.25, 0],
      [0.427, 0.42, 0],
    ],
    [0.044, 0.093, 0.115],
    0x915f27,
    14,
    9
  )
  m.curl(
    [
      [0.12, 0.118, 0],
      [0.245, 0.203, 0],
      [0.421, 0.392, 0],
    ],
    [0.021, 0.043, 0.07],
    0x2c1c12
  )
  m.oval([0.57, 0.478, 0], [0.319, 0.304, 0.276], bronze, [], 20)
  m.oval([0.71, 0.228, 0], [0.292, 0.322, 0.31], bronze, [], 20)
  m.oval([1.19, 0.09, 0], [0.843, 0.45, 0.429], 0x777263, [0, 0, -0.17], 22)
  m.oval([1.93, 0.044, 0], [0.584, 0.091, 0.29], umber, [0, 0, 0.05], 19)
  for (const d of [-1, 1]) {
    m.oval([0.407, 0.499, 0.232 * d], [0.048, 0.05, 0.027], 0xc18c45)
    m.oval([0.401, 0.497, 0.244 * d], [0.039, 0.04, 0.026], 0x100c06)
    m.oval([0.388, 0.507, 0.269 * d], [0.009, 0.009, 0.006], 0xfffbe5)
    m.oval([1.31, 0.181, 0.299 * d], [0.671, 0.292, 0.162], wing, [0, 0, -0.2], 21)
    for (let i = 0; i < 9; i++) {
      const h = 0.17 - i * 0.029
      m.oval(
        [1.5 + i * 0.032, 0.2 + h, d * (0.381 + 0.034 * Math.sin(i * 0.4))],
        [0.406, 0.061, 0.048],
        i === 4 || i === 5 ? 0xece2bf : i === 6 ? 0x2c5854 : 0x443e2d,
        [0, 0, -0.34 + i * 0.044],
        13
      )
    }
  }
  const beak = boy.userData.joint('Head').add(v(0.194, 0.226, 0.122))
  attach(boy, 'Head', 'Утка с ягодой', m, beak).rotateY(-0.69)
}
export function vessel(g) {
  const m = new Forms()
  m.lathe(
    [0, 0, 0],
    [
      [0.04, 0],
      [0.089, 0.06],
      [0.086, 0.23],
      [0.236, 0.57],
      [0.368, 0.91],
      [0.316, 1.08],
      [0.195, 1.19],
      [0, 1.24],
    ],
    0x183a5d,
    32
  )
  for (let i = 0; i < 6; i++)
    m.oval(
      [0.304 * Math.cos(i * 1.047), 1.14, 0.304 * Math.sin(i * 1.047)],
      [0.109, 0.178, 0.11],
      0x883321,
      [0.4, i * 1.047, 0]
    )
  for (let i = 0; i < 7; i++) m.ring([0, 0.39 + i * 0.097, 0], 0.151 + i * 0.037, 0.008, 0xe1c77c)
  const tip = g.userData.joint('Head').add(v(0.241, 0.216, 0.108))
  const axis = palm(g, 'Left').lerp(palm(g, 'Right'), 0.5).sub(tip)
  const jug = attach(g, 'LeftHand', 'Чешуйчатый синий сосуд', m, tip)
  const local = jug.parent.getWorldQuaternion(new T.Quaternion()).invert()
  jug.quaternion.copy(local).multiply(new T.Quaternion().setFromUnitVectors(v(0, 1, 0), axis.normalize()))
}

// Both inverted figures emerge through corollas. The arms pass below
// the folded petals, while the fork of the legs remains above the rim.
export function corolla(actor, ivory) {
  const m = new Forms(),
    { sin, cos } = Math
  const c = ivory ? 0xf1e5c0 : 0x231e1a
  m.lathe(
    [0, 0, 0],
    [
      [0.44, -1.36],
      [0.559, -1.07],
      [0.636, -0.64],
      [0.65, -0.2],
      [0.623, 0.072],
      [0.59, 0.084],
      [0.613, -0.2],
      [0.591, -0.64],
      [0.49, -1.13],
      [0.44, -1.36],
    ],
    c,
    32
  )
  if (!ivory)
    for (let j = 0; j < 27; j++) {
      const a = (TAU * j) / 27
      for (let n = 0; n < 3; n++)
        m.oval([0.65 * sin(a), -0.05 - n * 0.127, 0.65 * cos(a)], [0.013, 0.024, 0.013], 0xe4b762, [], 7)
    }
  for (let j = 0; j < 8; j++) {
    const a = (TAU * j) / 8,
      h = 0.748 + 0.162 * sin(j * 3.45)
    const p = (d, y) => [d * sin(a), y, d * cos(a)]
    const tint = (x, y, z) =>
      color(ivory ? 0xdabf90 : 0xb54846)
        .lerp(color(ivory ? 0xfff6dc : 0xffb3a1), Math.max(0, 1 - Math.abs(y + 0.92) * 1.4))
        .lerp(color(ivory ? 0xf5ebcc : 0x243448), Math.max(0, Math.min(1, (y + 0.86) * 1.6)))
    m.oval(p(0.655, -0.941), [0.351, h, 0.141], tint, [0.18, a, 0.08], 21)
    m.curl(
      [p(0.597, -1.564), p(0.798, -0.94), p(0.823, -0.94 + h * 0.64), p(0.788, -0.94 + h)],
      [0.013, 0.009, 0.007, 0.003],
      ivory ? 0xc8af77 : 0xe29469,
      16,
      5
    )
  }
  if (ivory)
    for (const d of [-1, 1]) {
      m.curl(
        [
          [d * 0.536, 0, 0.148],
          [d * 0.812, 0.26, 0.331],
          [d * 0.991, -0.19, 0.567],
          [d * 0.911, -0.51, 0.683],
        ],
        [0.02, 0.019, 0.016, 0.029],
        0x6c662d,
        21,
        6
      )
      for (let i = 0; i < 5; i++) {
        const a = (TAU * i) / 5
        m.oval(
          [d * 0.911 + 0.091 * sin(a), -0.62, 0.683 + 0.091 * cos(a)],
          [0.083, 0.151, 0.043],
          0x214265,
          [-0.45, a, 0],
          13
        )
      }
    }
  attach(
    actor,
    'Hips',
    ivory ? 'Слоновая кость и колокольчики' : 'Венчик с золотой каймой',
    m,
    actor.userData.joint('Hips')
  )
}
