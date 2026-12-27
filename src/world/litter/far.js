import { clamp, mix, TAU } from '../../paint.js'
import { pulse } from '../rig.js'

const period = 29.4,
  at = 22.5
const bell = (x) => Math.exp(-x * x)

export default {
  name: 'Поросёнок с тёмной щетиной',
  coat: 0x25211d,
  light: 0x94835f,
  barrel: 1.035,
  snout: 0.86,
  ear: 0.92,
  curl: 0.2,
  voice: ['grunt', 5.4, 0.072, period, 1.87, 'brush'],
  at,
  fur(x, y, z) {
    // The uppermost piglet has a dark flank and a narrow glint behind the ear.
    const rake = x + 0.84 * (y - 0.43) + 0.09 * z
    const locks = (0.5 + 0.5 * Math.cos(82 * rake + 0.8 * Math.sin(18 * x))) ** 2
    const mantle = bell((rake - 0.13) / 0.19) * bell((y - 0.467) / 0.057)
    const brow = bell((x - 0.28) / 0.058) * bell((y - 0.4 + 0.84 * (x - 0.28)) / 0.029)
    return clamp(0.035 + (0.085 + 0.26 * locks) * mantle + 0.31 * brow * bell(z / 0.034))
  },
  gesture(t, look) {
    const u = t - period * Math.floor(t / period)
    const half = u % (period / 2)
    const d = u - at
    // Pause between two short sniffs, then prick the ears before turning.
    const sniff =
      (pulse(half, 2.8, 3.29, 3.56, 3.92) + 0.72 * pulse(half, 4.04, 4.43, 5.15, 5.38)) *
      (1 - Math.abs(look))
    const listen = pulse(half, 5.24, 5.45, 6.95, 7.68)
    const face = pulse(half, 5.52, 6.29, 7.26, 8.71)
    const reply = pulse(d, -0.52, 0.12, 1.02, 1.73)
    const flick = pulse(d, 0.84, 1.03, 1.07, 1.25) - 0.36 * pulse(d, 1.25, 1.39, 1.43, 1.66)
    return {
      nod: -0.11 - 0.22 * sniff + 0.1 * face + 0.23 * reply,
      turn: mix(0.49 * look + 0.06 * Math.sin((TAU * 3 * u) / period), 0.37 - 0.25 * reply, face),
      ears: 0.055 + 0.14 * sniff - 0.28 * listen + 0.38 * reply - 0.09 * flick,
      tail: -0.14 * listen + 0.42 * flick,
      open: 0.065 * sniff,
    }
  },
}
