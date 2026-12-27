import { pulse } from '../rig.js'

export default {
  name: 'Молчальник за свечой',
  build: [0.51, -0.63, -0.57, -0.44],
  face: [-0.35, -0.61, 0.62, 0.51, 0.46, 0.84, -0.58, 0.13],
  tones: [-0.81, 0.53, 0.48, 0.42, -0.38],
  look: 0.1,
  pitch: 0.09,
  brace: 0.18,
  clutch: 0.41,
  voice: 'sigh',
  rate: 0.79,
  gain: 0.096,
  breath: 5.43,
  handPose: [-0.86, 0.17, 0.7, 0.024, 0.129, -0.12],
  exchange(t) {
    // A brief glance and a quiet sigh after the guest on his left.
    const partner = pulse(t, 3.38, 4.04, 4.48, 5.42)
    const hand = pulse(t, 3.86, 4.52, 4.84, 5.73)
    const inhale = pulse(t, 3.46, 3.91, 3.96, 4.27)
    const sigh = pulse(t, 4.02, 4.43, 4.63, 5.33)
    // He looks down at the flame later and briefly tightens his eyelids.
    const light = pulse(t, 14.56, 15.29, 15.86, 16.79)
    const squint = pulse(t, 15.01, 15.42, 15.67, 16.36)
    return {
      focus: t < 10 ? 'partner' : 'light',
      fix: 0.77 * partner + 0.68 * light,
      reach: 0.38 * hand,
      brow: 0.13 * inhale - 0.1 * squint,
      squint: 0.06 * sigh + 0.26 * squint,
      tilt: 0.032 * partner - 0.025 * light,
      incline: 0.019 * hand + 0.024 * light,
      breath: 0.23 * inhale - 0.26 * sigh,
      leftCurl: 0.16 * hand,
      rightCurl: 0.07 * squint,
      part: 0.23 * sigh,
    }
  },
}
