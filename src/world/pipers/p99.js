import { pulse } from '../rig.js'

export default {
  name: 'Заглядевшийся на сипуху',
  build: [0.39, -0.37, -0.52, 0.2],
  face: [0.16, -0.57, 0.55, 0.27, 0.46, 0.35, -0.27, 0.31],
  tones: [-0.26, 0.58, -0.53, -0.27, -0.23],
  look: 0.31,
  pitch: -0.82,
  brace: 0.21,
  lean: 0.043,
  hand: -1,
  shrug: 0.22,
  step: 2.18,
  gait: [0.186, 0.026, 0.031],
  voice: 'chuckle',
  rate: 0.97,
  gain: 0.105,
  reply: 2.48,
  breath: 3.36,
  phrase(t, beat) {
    const watch = pulse(t, -2.4, -1.83, 0.47, 3.19)
    const draw = pulse(t, -1.49, -0.63, -0.25, 0.37)
    const lamp = pulse(t, -1.04, -0.24, 0.35, 1.81)
    const answer = pulse(t, -0.12, 0.19, 0.51, 1.4)
    const settle = pulse(t, 1.13, 1.91, 2.42, 4.43)

    // He follows the lifted face, then lowers his eyes as the lantern swings.
    return {
      fix: 0.84 * watch + 0.12 * lamp,
      reach: (0.4 + 0.026 * Math.sin(beat - 0.61)) * lamp,
      pitch: -0.071 * watch + 0.091 * lamp + 0.026 * settle,
      tilt: 0.038 * watch - 0.056 * lamp + 0.012 * settle,
      brow: 0.166 * watch + 0.061 * draw - 0.128 * lamp,
      breath: 0.29 * draw - 0.225 * answer - 0.037 * settle,
      squint: 0.24 * lamp + 0.064 * answer,
      smile: 0.14 * answer + 0.047 * settle,
      part: 0.052 * draw + 0.15 * answer,
      incline: 0.013 * draw + 0.019 * lamp - 0.012 * settle,
      blink: 0.52 * pulse(t, 1.52, 1.7, 1.75, 2.01),
    }
  },
}
