import { clamp, mix } from '../../paint.js'
import { pulse } from '../rig.js'

const period = 29.4,
  at = 10.1
const bell = (x) => Math.exp(-x * x)

export default {
  name: 'Поросёнок со светлой холкой',
  coat: 0x322b23,
  light: 0xb9a986,
  barrel: 1.04,
  snout: 0.99,
  ear: 0.75,
  curl: 0.51,
  voice: ['grunt', 5.8, 0.078, period, 1.78, 'brush'],
  at,
  fur(x, y, z) {
    // The pale strokes follow the slope from the withers down to the brow.
    const slant = x + 0.93 * (y - 0.47)
    const shoulder = bell((slant - 0.15) / 0.125) * bell((y - 0.48) / 0.088)
    const locks = (0.5 + 0.5 * Math.cos(96 * slant + 0.9 * Math.sin(32 * z))) ** 2
    const brow = bell((x - 0.34) / 0.094) * bell((y - 0.35 + 0.71 * (x - 0.34)) / 0.047) * bell(z / 0.06)
    return clamp(0.09 * clamp((y - 0.24) * 4) + (0.24 + 0.63 * locks) * shoulder + 0.48 * brow)
  },
  gesture(t, look) {
    const u = t - period * Math.floor(t / period)
    // Hear the first piglet, turn, then lift the snout a second time to answer.
    const listen = pulse(u, 7.78, 7.97, 8.42, 8.86)
    const face = pulse(u, 7.93, 8.72, at + 1.23, at + 2.37)
    const reply = pulse(u, at - 0.38, at + 0.13, at + 0.26, at + 0.62)
    const echo = pulse(u, at + 0.58, at + 0.91, at + 1.03, at + 1.57)
    const wag = echo * Math.sin(9.3 * (u - at))
    const attention = Math.abs(look)
    const sniff =
      (1 - attention) * (pulse(u, 1.3, 2.15, 3.51, 4.46) + pulse(u, 17.34, 18.18, 19.72, 20.42))
    const nose = sniff * Math.sin(7.8 * u)
    const twitch = pulse(u, 20.06, 20.23, 20.34, 20.72) + pulse(u, 25.14, 25.27, 25.35, 25.69)
    return {
      nod:
        -0.18 - 0.15 * sniff + 0.048 * nose + 0.19 * face + 0.16 * reply + 0.1 * echo + 0.055 * attention,
      turn: mix(0.49 * look + 0.14 * nose, -0.28 + 0.09 * reply, face),
      ears: -0.23 * listen + 0.34 * reply + 0.12 * echo + 0.39 * twitch,
      tail: 0.48 * wag - 0.16 * listen + 0.17 * twitch,
      open: 0.09 * (sniff + nose),
    }
  },
}
