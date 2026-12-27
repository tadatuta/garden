import { pulse } from '../rig.js'

export default {
  name: 'По следу тени',
  build: [0.56, -0.44, -0.25, 0.53],
  face: [-0.45, 0.16, 0.77, 0.47, 0.65, 0.32, -0.68, 0.28],
  tones: [0.37, -0.37, -0.52, 0.69, 0.64],
  look: 0.49,
  pitch: 0.26,
  brace: 0.51,
  lean: 0.27,
  hand: -1,
  shrug: 0.41,
  step: 4.79,
  push: [0.101, 0.086, 0.023],
  voice: 'sigh',
  rate: 0.83,
  gain: 0.087,
  breath: 4.86,
  phrase(t, beat) {
    const trace = pulse(t, -2.29, -1.53, -0.35, 0.5)
    const inhale = pulse(t, -1.15, -0.54, -0.27, 0.1)
    const slip = pulse(t, -0.31, 0.03, 0.19, 0.72)
    const recover = pulse(t, 0.29, 0.88, 1.48, 2.46)
    const coast = pulse(t, 1.56, 2.32, 2.76, 4.51)
    const load = Math.sin(beat - 0.38)

    // He follows the edge of the ice, then catches the glide with his left arm.
    return {
      fix: 0.79 * trace + 0.08 * slip + 0.71 * recover + 0.22 * coast,
      reach: 0.11 * trace + (0.55 + 0.047 * load) * slip + 0.23 * recover + 0.07 * coast,
      pitch: 0.041 * trace - 0.053 * slip + 0.031 * recover,
      tilt: -0.019 * trace + (0.039 + 0.005 * load) * slip - 0.017 * recover,
      brow: -0.08 * trace + 0.23 * slip + 0.061 * recover,
      breath: 0.28 * inhale - 0.23 * slip - 0.071 * recover,
      squint: 0.21 * trace - 0.067 * slip + 0.14 * recover + 0.06 * coast,
      part: 0.07 * inhale + 0.21 * slip + 0.054 * recover,
      startle: 0.42 * slip,
      incline: 0.014 * trace - 0.029 * slip + (0.021 + 0.003 * load) * recover,
      blink: 0.61 * pulse(t, 0.91, 1.14, 1.17, 1.47),
    }
  },
}
