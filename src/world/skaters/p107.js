import { pulse } from '../rig.js'

export default {
  name: 'Озябший в тени',
  build: [0.85, 0.29, 0.09, 0.46],
  face: [0.36, 0.39, 0.64, -0.41, 0.21, 0.68, -0.53, -0.31],
  tones: [0.21, -0.55, 0.71, 0.68, 0.86],
  look: -0.61,
  pitch: 0.54,
  brace: 0.87,
  lean: 0.3,
  hand: -1,
  shrug: 0.43,
  step: 5.83,
  push: [0.098, 0.083, 0.036],
  voice: 'groan',
  rate: 0.79,
  gain: 0.086,
  breath: 2.72,
  phrase(t, beat) {
    const edge = pulse(t, -2.29, -1.28, 1.16, 3.12)
    const inhale = pulse(t, -1.47, -0.69, -0.43, 0.04)
    const slip = pulse(t, -0.45, -0.19, -0.08, 0.47)
    const groan = pulse(t, -0.09, 0.34, 0.82, 1.69)
    const recover = pulse(t, 0.47, 1.27, 2.04, 4.28)
    const weight = Math.cos(beat + 0.51)

    // He checks the cut ahead, catches his weight with the left hand and exhales through his teeth.
    return {
      fix: 0.72 * edge - 0.14 * slip + 0.11 * recover,
      reach: 0.12 * edge + (0.42 + 0.044 * weight) * slip + 0.16 * recover,
      pitch: 0.047 * edge - 0.06 * slip + 0.012 * recover,
      tilt: -0.018 * inhale + 0.043 * slip - 0.022 * recover,
      brow: -0.14 * edge + 0.27 * slip - 0.068 * groan,
      breath: 0.29 * inhale - 0.24 * groan - 0.057 * recover,
      squint: 0.13 * edge - 0.11 * slip + 0.19 * groan,
      part: 0.071 * inhale + 0.089 * slip + 0.237 * groan,
      startle: 0.56 * slip,
      incline: 0.019 * edge + 0.021 * groan - (0.024 + 0.004 * weight) * slip,
      leftCurl: -0.16 * slip + 0.082 * recover,
      rightCurl: 0.122 * inhale + 0.084 * groan,
      blink: 0.53 * pulse(t, 1.13, 1.34, 1.39, 1.64),
    }
  },
}
