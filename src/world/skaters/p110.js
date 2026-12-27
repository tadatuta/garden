import { pulse } from '../rig.js'

export default {
  name: 'Поклон у арфы',
  build: [0.49, -0.28, -0.41, 0.34],
  face: [-0.27, -0.39, 0.54, 0.31, -0.21, 0.63, -0.46, 0.37],
  tones: [-0.75, 0.32, -0.33, 0.57, -0.23],
  look: -0.26,
  pitch: 0.81,
  brace: 0.68,
  lean: 0.31,
  hand: 1,
  shrug: 0.3,
  step: 0.64,
  push: [0.124, 0.088, 0.037],
  voice: 'groan',
  rate: 0.88,
  gain: 0.106,
  breath: 4.17,
  phrase(t, beat) {
    const edge = pulse(t, -2.32, -1.36, 0.49, 2.38)
    const inhale = pulse(t, -1.16, -0.48, -0.29, 0.11)
    const slip = pulse(t, -0.43, 0.07, 0.26, 0.94)
    const recover = pulse(t, 0.43, 1.16, 1.54, 4.36)
    const load = Math.sin(beat + 0.32)

    // He watches the edge ahead and checks the stumble with his shoulders.
    return {
      fix: 0.78 * edge + 0.13 * slip,
      reach: 0.17 * edge + (0.47 + 0.018 * load) * slip + 0.13 * recover,
      pitch: 0.04 * edge + 0.027 * slip - 0.022 * recover,
      tilt: -0.023 * edge + (0.052 + 0.006 * load) * slip - 0.018 * recover,
      brow: 0.11 * edge + 0.16 * slip - 0.067 * recover,
      breath: 0.31 * inhale - 0.24 * slip - 0.055 * recover,
      squint: 0.12 * edge - 0.1 * slip + 0.14 * recover,
      part: 0.07 * inhale + 0.29 * slip + 0.046 * recover,
      startle: (0.56 + 0.016 * load) * slip,
      incline: 0.017 * edge + 0.021 * slip - 0.013 * recover,
      blink: 0.57 * pulse(t, 0.98, 1.22, 1.28, 1.62),
    }
  },
}
