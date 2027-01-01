import { calls } from '../calls.js'
import { clamp, mix, TAU } from '../../paint.js'
import { pulse } from '../rig.js'

const period = 29.4,
  at = 7.6,
  pitch = 1.58
const bell = (x) => Math.exp(-x * x)

export default {
  name: 'Поросёнок с хвостом-крючком',
  coat: 0x312b24,
  light: 0xb4a073,
  barrel: 0.91,
  snout: 1.13,
  ear: 0.81,
  curl: 0.6,
  voice: ['grunt', 6.3, 0.084, period, pitch, 'brush'],
  at,
  fur(x, y, z) {
    // Fine backward strokes, brightest over the leading shoulder.
    const slant = x + 0.74 * (y - 0.45)
    const grain = Math.sin(99 * slant + 1.7 * Math.sin(21 * z))
    const ridge = bell((slant - 0.08) / 0.27) * clamp((y - 0.35) * 5.8)
    const shoulder = bell((slant - 0.15) / 0.078) * bell((y - 0.46) / 0.085)
    const blaze = bell((x - 0.36) / 0.1) * bell(z / 0.04) * clamp((y - 0.3) * 10)
    return clamp(0.04 + (0.36 * ridge + 0.32 * shoulder) * (1 + 0.39 * grain) + 0.41 * blaze)
  },
  gesture(t, look) {
    const cycle = Math.floor(t / period),
      u = t - cycle * period,
      phase = (TAU * u) / period
    // Ears catch both calls. Only the first draws a prolonged reply.
    const half = u % 14.7
    const listen = pulse(half, 5.39, 5.72, 6.64, 7.55)
    const answer = pulse(u, 6.65, 7.52, 8.91, 9.93)
    const sniff = pulse(half, 1.04, 1.91, 3.05, 4.57)
    const tailFlick = pulse(u, 8.33, 8.57, 8.69, 9.2)

    // The alternate brush cue has no vocal envelope.
    const sample = (u - at) * pitch * 20,
      k = Math.floor(sample),
      env = calls.grunt.samples
    const open = cycle % 3 === 1 ? 0 : mix(env[k] ?? 0, env[k + 1] ?? 0, sample - k)
    const attention = Math.max(listen, answer)
    return {
      nod:
        -0.026 +
        0.075 * listen +
        0.105 * answer +
        0.075 * open -
        sniff * (0.21 + 0.052 * Math.sin(8 * half)),
      turn: mix(0.44 * look + 0.09 * Math.sin(4 * phase), -0.36, attention),
      ears: 0.045 - 0.27 * listen + 0.26 * answer + 0.12 * open + 0.13 * sniff,
      tail: 0.065 * Math.sin(9 * phase) + 0.29 * tailFlick,
      open,
    }
  },
}
