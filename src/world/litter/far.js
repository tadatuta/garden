import { clamp, mix, TAU } from '../../paint.js'
import { pulse } from '../rig.js'

const period = 29.4,
  at = 22.5
const bell = (x) => Math.exp(-x * x)

export default {
  name: 'Поросёнок с тёмной щетиной',
  coat: 0x25211d,
  light: 0x94835f,
  barrel: 1.01,
  snout: 0.9,
  ear: 0.86,
  curl: 0.29,
  voice: ['grunt', 5.4, 0.072, period, 1.87, 'brush'],
  at,
  fur(x, y, z) {
    // A few oblique glints below the dark crest and a fine streak on the brow.
    const rake = x + 0.84 * (y - 0.43) + 0.09 * z
    const locks = (0.5 + 0.5 * Math.cos(82 * rake + 0.8 * Math.sin(18 * x))) ** 2
    const flank = bell((rake - 0.066) / 0.21) * bell((y - 0.425) / 0.067)
    const brow = bell((x - 0.31) / 0.064) * bell((y - 0.38 + 0.77 * (x - 0.31)) / 0.037)
    return clamp(0.042 + (0.105 + 0.305 * locks) * flank + 0.49 * brow * bell(z / 0.028))
  },
  gesture(t, look) {
    const u = t - period * Math.floor(t / period)
    const half = u % (period / 2)
    const d = u - at
    // Break off sniffing at both calls. On the second, hold the turn and answer.
    const sniff = pulse(half, 2.8, 3.62, 5.25, 5.66) * (1 - Math.abs(look))
    const listen = pulse(half, 5.34, 5.57, 6.95, 7.68)
    const face = pulse(half, 5.52, 6.29, 7.26, 8.71)
    const reply = pulse(d, -0.52, 0.12, 1.02, 1.73)
    const wag = pulse(d, 0.68, 1.03, 1.58, 2.04) * Math.sin(12.4 * d)
    return {
      nod: -0.11 - sniff * (0.21 + 0.062 * Math.sin(9 * half)) + 0.1 * face + 0.23 * reply,
      turn: mix(0.49 * look + 0.06 * Math.sin((TAU * 3 * u) / period), 0.37 - 0.25 * reply, face),
      ears: 0.055 + 0.14 * sniff - 0.28 * listen + 0.38 * reply - 0.1 * wag,
      tail: -0.14 * listen + 0.54 * wag,
      open: 0.065 * sniff,
    }
  },
}
