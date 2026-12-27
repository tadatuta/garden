import { pulse } from '../rig.js'

export default {
  name: 'Поклон золотому полозу',
  build: [0.39, -0.34, -0.43, 0.48],
  face: [0.19, -0.52, 0.59, -0.28, 0.47, 0.72, -0.32, -0.33],
  tones: [-0.52, 0.54, -0.4, 0.81, -0.23],
  look: -0.16,
  pitch: 1.01,
  brace: 0.89,
  lean: 0.307,
  hand: -1,
  shrug: 0.17,
  step: 5.17,
  voice: 'groan',
  rate: 0.94,
  gain: 0.109,
  breath: 3.36,
  phrase(t, beat) {
    const watch = pulse(t, -2.33, -1.52, 1.45, 4.62)
    const catchBreath = pulse(t, -0.93, -0.36, -0.23, 0.32)
    const slip = pulse(t, -0.42, -0.13, 0.05, 0.79)
    const groan = pulse(t, 0.01, 0.44, 0.78, 1.75)
    const settle = pulse(t, 1.19, 1.88, 2.37, 4.46)
    const load = Math.sin(beat - 0.61)

    // The runner shifts. He folds closer over the metal and exhales once his weight is set.
    return {
      fix: 0.72 * watch + 0.17 * slip + 0.11 * settle,
      reach: 0.14 * watch + (0.54 + 0.055 * load) * slip + 0.19 * groan + 0.07 * settle,
      pitch: 0.024 * watch + 0.041 * slip - 0.014 * settle,
      tilt: -0.043 * slip + 0.022 * settle,
      brow: 0.24 * slip - 0.15 * groan - 0.053 * settle,
      breath: 0.26 * catchBreath - 0.28 * groan,
      squint: 0.061 * watch + 0.24 * groan + 0.068 * settle,
      part: 0.072 * catchBreath + 0.31 * groan,
      startle: (0.69 + 0.036 * load) * slip,
      incline: 0.01 * watch + 0.031 * slip - 0.013 * settle,
      blink: 0.52 * pulse(t, 1.23, 1.44, 1.49, 1.77),
    }
  },
}
