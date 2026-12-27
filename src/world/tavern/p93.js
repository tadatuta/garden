import { pulse } from '../rig.js'

export default {
  name: 'Седой у огня',
  build: [0.94, -0.14, 0.29, -0.25],
  face: [0.16, 0.43, -0.37, 0.29, 0.61, 0.54, -0.46, -0.47],
  tones: [0.32, -0.12, 0.64, 0.24, -0.19],
  look: -0.68,
  pitch: 0.54,
  brace: 0.34,
  clutch: 0.62,
  gain: 0.087,
  voice: 'sigh',
  rate: 0.69,
  breath: 6.08,
  handPose: [-0.91, 0.35, -0.13, 0.095, 0.19, -0.181],
  exchange(t) {
    const partner = pulse(t, 10.55, 11.28, 12.76, 13.77)
    const inhale = pulse(t, 10.91, 11.42, 11.49, 11.83)
    const hand = pulse(t, 11.13, 11.83, 12.41, 13.48)
    const sigh = pulse(t, 11.62, 12.04, 12.21, 13.23)
    const flame = pulse(t, 16.19, 16.94, 17.44, 18.36)
    const recoil = pulse(t, 16.66, 17.08, 17.19, 17.95)
    return {
      focus: t < 15.1 ? 'partner' : 'light',
      fix: 0.81 * partner + 0.71 * flame,
      reach: 0.32 * hand,
      brow: 0.14 * inhale - 0.15 * recoil,
      smile: 0.025 * partner - 0.1 * sigh,
      squint: 0.078 * sigh + 0.24 * recoil,
      tilt: 0.03 * partner - 0.038 * flame,
      incline: 0.019 * hand - 0.027 * recoil,
      breath: 0.26 * inhale - 0.31 * sigh + 0.11 * recoil,
      leftCurl: 0.126 * hand,
      rightCurl: 0.088 * recoil,
      part: 0.245 * sigh,
    }
  },
}
