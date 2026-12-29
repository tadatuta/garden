import { Matrix4 } from 'three'
import { smallFlame } from '../firelight.js'
import { Model, brown, cream, gold, ink } from '../art.js'
import { person } from '../people.js'
import { penitent } from '../costume.js'
import { X, Z } from '../map.js'
import { color } from '../../paint.js'
import p90 from './p90.js'
import p91 from './p91.js'
import p92 from './p92.js'
import p93 from './p93.js'

// All dimensions in the Tree Man's frame. The seat and the floor under
// the heels share a plane. The tabletop clears the raised knees.
export function supper(w, m) {
  const wood = (x, y, z) =>
    color(0x804528).multiplyScalar(
      0.89 + 0.086 * Math.sin(83 * z + 1.9 * Math.sin(3 * x)) + 0.103 * Math.sin(25 * z - x)
    )
  for (let j = 0; j < 9; j++) {
    const z = 3.354 + 0.268 * j
    m.box([-0.62, 6.316, z], [4.29, 0.192, 0.264], j % 2 ? 0x53311c : 0x61391e)
    for (const d of [-1, 1]) m.oval([-0.62 + d * 1.991, 6.411, z], [0.023, 0.008, 0.021], 0x876845, [], 6)
  }
  for (const d of [-1, 1]) {
    const x = -0.62 + d * 1.88
    m.rod([x, 6.41, 4.99], [x, 7.131, 4.99], 0.105, 0.073, 0x572d1c)
    for (const y of [6.49, 6.54, 6.95, 7.03]) m.ring([x, y, 4.99], 0.104, 0.017, brown, undefined, 12)
    m.rod([x, 6.14, 3.08], [x, 6.236, 5.69], 0.077, 0.113, 0x513525)
  }
  m.box([-0.62, 7.125, 5.072], [4.245, 0.087, 0.733], wood)
  m.box([-0.62, 7.094, 5.438], [4.262, 0.048, 0.019], 0xc08043)
  m.box([-0.62, 6.298, 5.647], [4.36, 0.157, 0.061], brown)
  // Wax drips, wick and a small warm centre instead of a row of bulbs.
  const flames = []
  for (const [i, [x, h, z]] of [
    [-1.375, 0.23, 5.118],
    [0.185, 0.145, 5.063],
  ].entries()) {
    const y = 7.17
    m.lathe(
      [x, y, z],
      [
        [0.01, 0],
        [0.118, 0],
        [0.121, 0.019],
        [0.069, 0.027],
        [0.052, 0.051],
        [0.046, 0.081],
      ],
      gold,
      18
    )
    m.rod([x, y + 0.055, z], [x, y + h + 0.059, z], 0.047, 0.042, cream, 16)
    for (let j = 0; j < 5; j++) {
      const a = j * 1.275
      m.oval(
        [x + 0.041 * Math.sin(a), y + h + 0.031 - 0.009 * j, z + 0.042 * Math.cos(a)],
        [0.009, 0.041 + 0.012 * j, 0.009],
        0xeac699,
        [],
        6
      )
    }
    m.rod([x, y + h + 0.05, z], [x + 0.008, y + h + 0.105, z], 0.007, 0.006, ink)
    const flame = new Model(w, 1551, 524, 'Огонь свечи')
    flame.luminous(flame.oval([0, 0.045, 0], [0.036, 0.069, 0.034], 0xffbe40, [], 10))
    flame.luminous(flame.rod([0, 0.061, 0], [0.016, 0.166, 0.009], 0.034, 0.001, 0xffde78))
    const o = flame.place(0.95, 0, 0, 0.95 * (y + h + 0.093))
    o.material = smallFlame(w, 0.166)
    o.position.x += 0.95 * x
    o.position.z += 0.95 * z
    flames.push(o)
    w.animate.push((t) => {
      o.rotation.z = 0.085 * Math.sin(5 * t + 2 * i) + 0.029 * Math.sin(18.3 * t + i)
      o.scale.y = 0.92 + 0.082 * Math.cos(8.1 * t + i) + 0.047 * Math.sin(4.27 * t)
    })
  }
  const seats = []
  const guests = [p90, p91, p92, p93]
  for (let i = 0; i < 4; i++) {
    const x = -1.88 + i * 0.843 - (i === 2 ? 0.068 : 0)
    const o = person(
      w,
      1528 + i * 9,
      554,
      1.114,
      [0.106, -0.043, 0.077, -0.129][i],
      'sit',
      i,
      6.412 * 0.95 + 0.004,
      0,
      0,
      false
    )
    o.position.x = X(1551) + 0.95 * x
    o.position.z = Z(524) + 0.95 * 4.006
    seats.push(o.actor)
    o.actor.supper = i + 1
    o.actor.support = {
      18: new Matrix4().makeTranslation(0.042, 0, 0.023),
      21: new Matrix4(),
      24: new Matrix4(),
    }
    penitent(w, o, guests[i], 19.34, [1.26, 4.13, 7.53, 11.62][i])
  }
  // The shared clock is independent of voice playback and of whether
  // the next chair has just been culled. Each turn starts with the eyes.
  for (const [i, a] of seats.entries()) {
    const neighbour = seats[i ^ 1]
    const flame = flames[i >> 1]
    a.focusTarget = neighbour
    a.study = (seconds) => {
      const { focus, ...cue } = a.character.exchange(seconds % a.character.cue[0])
      a.focusTarget = focus === 'light' ? flame : neighbour
      return cue
    }
  }
}
