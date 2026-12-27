import { clamp, mix, TAU } from '../../paint.js'
import { pulse } from '../rig.js'

const period = 29.4,
  at = 25.4,
  pitch = 1.66
const bell = (x) => Math.exp(-x * x)

export default {
  name: 'Поросёнок с хвостом-колечком',
  coat: 0x29261f,
  light: 0xab9d78,
  barrel: 1.1,
  snout: 0.95,
  ear: 1.12,
  curl: 1.14,
  voice: ['grunt', 5.9, 0.077, period, pitch, 'brush'],
  at,
  fur(x, y, z) {
    // Short, slanting flecks pick out the shoulder above a dark flank.
    const rake = x + 0.76 * (y - 0.46)
    const tips = (0.5 + 0.5 * Math.sin(108 * rake + 1.2 * Math.sin(17 * z))) ** 2
    const crest = bell((rake - 0.04) / 0.19) * clamp((y - 0.39) * 7.7)
    const brow = bell((x - 0.32) / 0.057) * bell((y - 0.367 + 0.68 * (x - 0.32)) / 0.034)
    return clamp(0.033 + crest * (0.18 + 0.44 * tips) + 0.66 * brow * bell(z / 0.04))
  },
  gesture(t, look) {
    const u = t - period * Math.floor(t / period)
    const half = u % (period / 2)
    const phase = (TAU * u) / period
    // Take two short sniffs before turning toward the sow's call.
    const sniff =
      (0.69 * pulse(half, 2.04, 2.57, 2.83, 3.48) + pulse(half, 3.66, 4.33, 4.96, 5.52)) *
      (1 - Math.abs(look))
    const prick = pulse(half, 5.31, 5.51, 6.25, 7.14)
    const glance = pulse(half, 5.46, 6.13, 7.29, 8.58)
    // The little loop starts swinging before the reply. The snout
    // rises on the first grunt and dips sharply on the last one.
    const beat = (u - at) * pitch
    const lift = pulse(beat, -1.12, 0.25, 1.42, 2.48)
    const dip = pulse(beat, 1.56, 1.86, 1.96, 2.71)
    const wag = pulse(beat, -2.22, -0.74, 1.32, 3.23) * Math.sin(6.9 * beat)
    return {
      nod: -0.093 - 0.24 * sniff + 0.19 * glance + 0.31 * lift - 0.2 * dip,
      turn: mix(0.46 * look + 0.22 * sniff * Math.sin(1.7 * half), 0.39, glance) - 0.08 * lift,
      ears: 0.045 + 0.14 * sniff - 0.29 * prick + 0.19 * lift + 0.33 * dip,
      tail: 0.072 * Math.sin(8 * phase) - 0.28 * prick + 0.55 * wag,
      open: 0.038 * sniff,
    }
  },
}
