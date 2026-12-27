import { pulse } from '../rig.js'

export default {
  name: 'Считающий шаги',
  build: [0.73, 0.44, 0.31, 0.64],
  face: [0.14, 0.63, 0.29, 0.43, 0.56, 0.58, -0.28, 0.13],
  tones: [-0.29, 0.35, 0.59, 0.41, 0.24],
  look: 0.12,
  pitch: 0.74,
  brace: 0.42,
  lean: 0.23,
  hand: -1,
  shrug: 0.16,
  step: 3.54,
  push: [0.096, 0.084, 0.027],
  voice: 'sigh',
  rate: 0.77,
  gain: 0.089,
  breath: 5.29,
  phrase(t, beat) {
    const count = pulse(t, -2.32, -1.47, -0.48, 0.21)
    const inhale = pulse(t, -1.06, -0.54, -0.36, 0.08)
    const slip = pulse(t, -0.37, -0.04, 0.13, 0.83)
    const recover = pulse(t, 0.26, 0.87, 1.59, 3.69)
    const load = Math.sin(beat)

    // His lips count the pushes while he watches the cut in the ice ahead.
    // When a blade slips, his free hand checks the sway and drops again.
    return {
      fix: 0.79 * count + 0.11 * slip + 0.62 * recover,
      reach: (0.11 + 0.03 * load) * count + (0.53 + 0.05 * load) * slip + 0.18 * recover,
      pitch: 0.026 * count - 0.037 * slip + 0.013 * recover,
      tilt: (0.034 - 0.016 * load) * slip - 0.022 * recover,
      brow: -0.13 * count + 0.22 * slip - 0.065 * recover,
      breath: 0.21 * inhale - 0.24 * slip - 0.069 * recover,
      squint: 0.18 * count + 0.14 * slip + 0.16 * recover,
      part: (0.054 + 0.027 * Math.cos(beat)) * count + 0.16 * slip + 0.042 * recover,
      startle: 0.47 * slip,
      incline: -0.014 * slip + 0.022 * recover,
      blink: 0.49 * pulse(t, 0.87, 1.1, 1.16, 1.48),
    }
  },
}
