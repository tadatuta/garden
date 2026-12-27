import { pulse } from '../rig.js'

export default {
  name: 'Ласточка на лезвии',
  build: [0.27, -0.36, -0.57, 0.04],
  face: [-0.18, -0.37, 0.66, 0.24, 0.19, 0.32, -0.34, -0.4],
  tones: [-0.63, 0.24, -0.57, 0.68, 0.2],
  look: 0.62,
  pitch: 0.43,
  brace: 0.48,
  lean: 0.18,
  hand: -1,
  shrug: 0.51,
  step: 1.64,
  push: [0.102, 0.082, 0.043],
  voice: 'sigh',
  rate: 1.09,
  gain: 0.094,
  breath: 3.64,
  phrase(t, beat) {
    const edge = pulse(t, -2.34, -1.26, 1.31, 3.27)
    const inhale = pulse(t, -1.09, -0.38, -0.14, 0.21)
    const slip = pulse(t, -0.42, -0.1, 0.15, 0.89)
    const sigh = pulse(t, -0.08, 0.32, 0.62, 1.52)
    const settle = pulse(t, 0.69, 1.31, 1.93, 4.45)
    const side = Math.sin(beat - 0.18)

    // He follows the cut in the ice and checks the slip with his open arms.
    return {
      fix: 0.76 * edge + 0.15 * slip,
      reach: 0.11 * edge + (0.64 + 0.068 * side) * slip + 0.21 * settle,
      pitch: 0.064 * edge - 0.039 * slip,
      tilt: (0.041 + 0.016 * side) * slip - 0.021 * settle,
      brow: 0.25 * slip - 0.11 * edge,
      breath: 0.29 * inhale - 0.27 * sigh - 0.042 * settle,
      squint: 0.19 * edge - 0.12 * slip + 0.072 * settle,
      part: 0.057 * inhale + 0.21 * sigh,
      startle: 0.69 * slip,
      incline: (0.028 + 0.005 * side) * slip - 0.017 * settle,
      blink: 0.49 * pulse(t, 0.82, 1.07, 1.11, 1.4),
    }
  },
}
