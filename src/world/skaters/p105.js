import { pulse } from '../rig.js'

export default {
  name: 'Цапля у полыньи',
  build: [0.64, -0.76, -0.48, -0.48],
  face: [-0.51, -0.71, 0.78, 0.75, 0.65, 0.89, -0.41, 0.31],
  tones: [-0.54, 0.17, 0.43, 0.74, 0.51],
  look: -0.31,
  pitch: 0.89,
  brace: 0.97,
  lean: 0.25,
  hand: 1,
  shrug: 0.53,
  step: 4.27,
  push: [0.103, 0.121, 0.032],
  voice: 'sigh',
  rate: 1.08,
  gain: 0.093,
  breath: 2.87,
  phrase(t, beat) {
    const watch = pulse(t, -2.27, -1.34, 0.82, 2.71)
    const inhale = pulse(t, -1.03, -0.37, -0.17, 0.19)
    const slip = pulse(t, -0.39, -0.08, 0.09, 0.78)
    const steady = pulse(t, 0.36, 0.91, 1.22, 2.38)
    const exhale = pulse(t, -0.04, 0.25, 0.61, 1.57)
    const weight = Math.sin(beat)

    // He watches the ice ahead and opens his right arm as the blade skids.
    return {
      fix: 0.78 * watch + 0.12 * steady,
      reach: 0.1 * watch + (0.54 + 0.075 * weight) * slip + 0.16 * steady,
      pitch: 0.058 * watch - 0.035 * slip,
      tilt: -0.016 * watch + (0.032 + 0.012 * weight) * slip - 0.017 * steady,
      brow: -0.115 * watch + 0.29 * slip - 0.057 * steady,
      breath: 0.31 * inhale - 0.27 * exhale,
      squint: 0.17 * watch - 0.1 * slip + 0.11 * steady,
      part: 0.046 * inhale + 0.24 * exhale,
      startle: (0.37 + 0.052 * weight) * slip,
      incline: 0.012 * watch - 0.028 * slip + 0.019 * steady,
      rightCurl: -0.12 * slip + 0.09 * steady,
      blink: 0.57 * pulse(t, 1.47, 1.69, 1.72, 1.98),
    }
  },
}
