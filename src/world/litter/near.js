import { clamp, mix, TAU } from '../../paint.js'
import { pulse } from '../rig.js'

const period = 29.4,
  at = 13.6,
  pitch = 1.71
const bell = (x) => Math.exp(-x * x)

export default {
  name: 'Поросёнок со светлыми щёчками',
  coat: 0x2d2921,
  light: 0xb09c74,
  barrel: 1.13,
  snout: 0.94,
  ear: 1.02,
  curl: 0.88,
  voice: ['grunt', 5.7, 0.081, period, pitch, 'brush'],
  at,
  fur(x, y, z) {
    // A dark flank under the oblique strokes of the crest and a few pale cheek hairs.
    const slant = x + 0.88 * (y - 0.49)
    const cheek = bell((x - 0.304) / 0.052) * bell((y - 0.317 + 0.46 * (x - 0.304)) / 0.025)
    const ridge = bell((slant + 0.035) / 0.225) * clamp((y - 0.397) * 7.5)
    const grain = (0.5 + 0.5 * Math.cos(96 * slant + 1.3 * Math.sin(22 * z))) ** 2
    return clamp(
      0.027 +
        ridge * (0.17 + 0.48 * grain) +
        cheek * (0.23 + 0.42 * grain) * clamp((Math.abs(z) - 0.04) * 18)
    )
  },
  gesture(t, look) {
    const u = t - period * Math.floor(t / period)
    const phase = (TAU * u) / period
    // Follow one patch of grass with two dips, then briefly check the slope.
    const first = pulse(u, 9.82, 10.48, 10.81, 11.53)
    const second = pulse(u, 11.36, 12.04, 12.54, 13.49)
    const trail = first + second + pulse(u, 23.1, 24.43, 26.04, 27.27)
    const sniff = trail * Math.sin(9.2 * u)
    const listen = pulse(u % 14.7, 5.58, 5.79, 6.29, 7.28)
    const lift = pulse(u, at - 0.68, at + 0.13, at + 1.16, at + 2.32)
    // Four short impulses follow the grunt. The shared rig drives the jaw.
    const beat = (u - at) * pitch
    const bob =
      0.8 * bell((beat - 0.25) / 0.16) +
      0.55 * bell((beat - 0.85) / 0.14) +
      0.68 * bell((beat - 1.4) / 0.14) +
      bell((beat - 1.85) / 0.18)
    const wag = pulse(beat, 0.4, 1.1, 2.16, 3.64)
    const glance = (0.31 + 0.12 * lift) * look + 0.04 * Math.sin(3 * phase)
    return {
      nod: -0.19 - 0.17 * trail + 0.032 * sniff + 0.1 * listen + 0.245 * lift + 0.102 * bob,
      turn: mix(glance, -0.11 + 0.19 * second + 0.049 * sniff, trail),
      ears: 0.04 + 0.19 * first + 0.07 * trail - 0.28 * listen + 0.19 * lift + 0.26 * bob,
      tail: 0.09 * Math.sin(7 * phase) - 0.19 * listen + 0.51 * wag * Math.sin(6.3 * beat),
      open: 0.058 * (trail + sniff),
    }
  },
}
