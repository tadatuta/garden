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
  snout: 0.95,
  ear: 0.84,
  curl: 0.56,
  voice: ['grunt', 5.8, 0.078, period, 1.78, 'brush'],
  at,
  fur(x, y, z) {
    // Short, pale locks slope back from the shoulder, fading before the rump.
    const slant = x + 0.72 * (y - 0.44) + 0.06 * z
    const shoulder = bell((slant - 0.11) / 0.152) * bell((y - 0.45) / 0.073)
    const locks = (0.5 + 0.5 * Math.cos(92 * slant + Math.sin(19 * x))) ** 2
    const brow = bell((x - 0.33) / 0.085) * bell((y - 0.36 + 0.62 * (x - 0.33)) / 0.05) * bell(z / 0.045)
    return clamp(0.12 * clamp((y - 0.24) * 4) + (0.26 + 0.61 * locks) * shoulder + 0.54 * brow)
  },
  gesture(t, look) {
    const u = t - period * Math.floor(t / period)
    // Hear the first piglet, turn, then lift the snout a second time to answer.
    const listen = pulse(u, 7.78, 7.97, 8.42, 8.86)
    const face = pulse(u, 7.93, 8.72, at + 1.23, at + 2.37)
    const reply = pulse(u, at - 0.38, at + 0.13, at + 1.09, at + 1.57)
    const wag = pulse(u, at, at + 0.39, at + 1.08, at + 1.96) * Math.sin(9.3 * (u - at))
    const attention = Math.abs(look)
    const sniff =
      (1 - attention) * (pulse(u, 1.3, 2.15, 3.51, 4.46) + pulse(u, 17.34, 18.18, 19.72, 20.42))
    const nose = sniff * Math.sin(7.8 * u)
    const twitch = pulse(u, 20.06, 20.23, 20.34, 20.72) + pulse(u, 25.14, 25.27, 25.35, 25.69)
    return {
      nod: -0.15 - 0.18 * sniff + 0.048 * nose + 0.19 * face + 0.16 * reply + 0.055 * attention,
      turn: mix(0.49 * look + 0.14 * nose, -0.28 + 0.09 * reply, face),
      ears: -0.23 * listen + 0.34 * reply + 0.39 * twitch,
      tail: 0.48 * wag - 0.16 * listen + 0.17 * twitch,
      open: 0.09 * (sniff + nose),
    }
  },
}
