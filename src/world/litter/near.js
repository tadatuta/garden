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
  barrel: 1.08,
  snout: 0.98,
  ear: 1.11,
  curl: 0.78,
  voice: ['grunt', 5.7, 0.081, period, pitch, 'brush'],
  at,
  fur(x, y, z) {
    // Small flecks below the eyes, with a much duller comb along the back.
    const cheek = bell((x - 0.297) / 0.054) * bell((y - 0.292 + 0.29 * (x - 0.297)) / 0.029)
    const ridge = bell((x - 0.045) / 0.24) * clamp((y - 0.329) * 5.4)
    const grain = Math.cos(87 * (x + 0.66 * y) + 1.3 * Math.sin(22 * z))
    return clamp(0.035 + ridge * (0.28 + 0.14 * grain) + 0.77 * cheek * clamp((Math.abs(z) - 0.03) * 20))
  },
  gesture(t, look) {
    const u = t - period * Math.floor(t / period)
    const phase = (TAU * u) / period
    // Trace a scent across the grass, then lift the nose towards the viewer.
    const trail = pulse(u, 9.82, 10.81, 12.31, 13.49) + pulse(u, 23.1, 24.43, 26.04, 27.27)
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
    const glance = (0.39 + 0.1 * lift) * look + 0.07 * Math.sin(3 * phase)
    return {
      nod: -0.11 - 0.24 * trail + 0.047 * sniff + 0.13 * listen + 0.245 * lift + 0.102 * bob,
      turn: mix(glance, 0.31 * Math.sin(2.6 * u), trail),
      ears: 0.04 + 0.23 * trail - 0.28 * listen + 0.19 * lift + 0.26 * bob,
      tail: 0.09 * Math.sin(7 * phase) - 0.19 * listen + 0.51 * wag * Math.sin(6.3 * beat),
      open: 0.058 * (trail + sniff),
    }
  },
}
