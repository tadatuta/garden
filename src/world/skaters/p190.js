import { pulse } from '../rig.js'

export default {
  name: 'Тонущий у носа конька',
  build: [0.37, 0.16, 0.53, -0.31],
  face: [0.28, 0.15, 0.58, -0.32, -0.27, 0.54, 0.43, -0.37],
  tones: [-0.87, 0.49, 0.29, 0.47, 0.6],
  look: -0.28,
  pitch: 0.24,
  brace: 0.82,
  lean: 0.19,
  hand: -1,
  shrug: 0.36,
  step: 3.87,
  voice: 'groan',
  rate: 1.23,
  gain: 0.108,
  breath: 2.63,
  phrase(t, beat) {
    const follow = pulse(t, -2.31, -1.45, 0.14, 1.05)
    const inhale = pulse(t, -0.97, -0.44, -0.13, 0.39)
    const slip = pulse(t, -0.29, -0.01, 0.29, 0.96)
    const hold = pulse(t, 0.31, 0.89, 1.47, 2.66)
    const recover = pulse(t, 1.19, 1.83, 2.81, 4.67)
    const pull = Math.sin(beat - 0.61)

    // He tracks the toe of the skate and tightens his grip as it slips away.
    return {
      fix: 0.82 * follow + 0.1 * slip + 0.56 * hold + 0.24 * recover,
      reach: 0.24 * follow + (0.69 + 0.047 * pull) * slip + 0.38 * hold + 0.13 * recover,
      pitch: -0.018 * follow - 0.05 * slip + 0.029 * recover,
      tilt: -0.018 * follow + 0.047 * slip + 0.021 * hold,
      brow: 0.06 * follow + 0.08 * inhale + 0.166 * slip - 0.12 * hold,
      breath: 0.34 * inhale - 0.1 * slip - 0.21 * hold + 0.083 * recover,
      squint: 0.09 * follow + 0.17 * slip + 0.19 * hold,
      part: 0.08 * inhale + 0.21 * slip + 0.16 * hold + 0.028 * recover,
      startle: 0.71 * slip + 0.094 * hold,
      incline: (0.029 + 0.005 * pull) * slip + 0.014 * hold - 0.025 * recover,
      blink: 0.55 * pulse(t, 1.54, 1.74, 1.79, 2.03),
    }
  },
}
