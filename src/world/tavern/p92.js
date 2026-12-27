import { pulse } from '../rig.js'

export default {
  name: 'Румянощёкий балагур',
  build: [0.38, -0.39, -0.58, -0.19],
  face: [-0.37, -0.43, 0.64, 0.27, 0.09, 0.34, 0.39, -0.23],
  tones: [-0.78, 0.25, 0.12, -0.38, -0.61],
  look: 0.57,
  pitch: 0.14,
  brace: 0.24,
  clutch: 0.43,
  gain: 0.112,
  voice: 'chuckle',
  rate: 1.19,
  breath: 3.46,
  handPose: [-0.43, -0.16, 1.72, -0.067, 0.139, -0.057],
  exchange(t) {
    const flame = pulse(t, 6.82, 7.34, 8.07, 8.72)
    const inhale = pulse(t, 6.84, 7.11, 7.15, 7.4)
    const laugh = pulse(t, 7.28, 7.53, 7.65, 7.95)
    const echo = pulse(t, 7.88, 8.16, 8.23, 8.58)
    const hand = pulse(t, 7.06, 7.65, 8.24, 8.96)
    const listen = pulse(t, 11.48, 12.05, 13.72, 14.44)
    const nod = pulse(t, 13.09, 13.42, 13.49, 13.94)
    return {
      focus: t < 10 ? 'light' : 'partner',
      fix: 0.63 * flame + 0.71 * listen,
      reach: 0.61 * hand,
      brow: 0.12 * inhale + 0.1 * listen - 0.07 * nod,
      smile: 0.13 * flame + 0.15 * laugh + 0.09 * echo + 0.13 * nod,
      squint: 0.2 * laugh + 0.13 * echo,
      tilt: -0.029 * flame + 0.031 * listen,
      incline: 0.021 * hand + 0.034 * nod,
      breath: 0.16 * inhale - 0.25 * laugh - 0.16 * echo - 0.08 * nod,
      leftCurl: 0.057 * hand,
      rightCurl: 0.14 * hand + 0.057 * laugh,
      part: 0.28 * laugh + 0.16 * echo + 0.081 * nod,
    }
  },
}
