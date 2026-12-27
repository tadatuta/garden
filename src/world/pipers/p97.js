import { pulse } from '../rig.js'

export default {
  name: 'Крадущийся за шлейфом',
  build: [0.46, -0.32, -0.47, 0.15],
  face: [0.08, -0.48, 0.38, 0.12, 0.19, 0.43, -0.43, 0.14],
  tones: [-0.86, 0.49, -0.24, -0.42, -0.34],
  look: -0.23,
  pitch: 0.61,
  brace: 0.78,
  lean: 0.208,
  hand: -1,
  shrug: 0.066,
  step: 5.91,
  voice: 'sigh',
  rate: 0.82,
  breath: 4.86,
  gain: 0.094,
  reply: 1.81,
  gait: [0.16, 0.022, 0.03],
  phrase(t, beat) {
    // First follow her lifted sleeve with the eyes, then answer toward her trailing hand.
    const watch = pulse(t, -2.4, -1.64, 0.84, 2.85)
    const gather = pulse(t, -1.47, -0.66, -0.21, 0.26)
    const answer = pulse(t, -0.31, 0.14, 0.61, 1.54)
    const settle = pulse(t, 1.18, 1.91, 2.23, 4.8)
    const step = Math.sin(beat)
    return {
      fix: 0.88 * watch,
      reach: (0.16 * gather + 0.44 * answer) * (0.94 + 0.06 * step),
      tilt: -0.036 * watch + 0.012 * settle,
      brow: 0.13 * watch + 0.08 * answer,
      breath: 0.28 * gather - 0.15 * answer,
      squint: 0.09 * watch + 0.07 * settle,
      smile: -0.045 * answer,
      part: 0.07 * gather + 0.33 * answer,
      incline: 0.013 * gather + (0.022 + 0.003 * step) * answer,
      blink: 0.56 * pulse(t, 1.66, 1.85, 1.92, 2.17),
    }
  },
}
