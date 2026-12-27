import { pulse } from '../rig.js'

export default {
  name: 'Отпрянувший от колпицы',
  build: [0.23, -0.46, -0.54, 0.19],
  face: [-0.35, -0.37, 0.61, 0.49, 0.24, 0.46, 0.32, 0.53],
  tones: [-0.76, 0.46, -0.41, 0.72, 0.3],
  look: 0.91,
  pitch: 0.59,
  brace: 0.95,
  lean: 0.24,
  hand: 1,
  shrug: 0.42,
  step: 2.17,
  push: [0.126, 0.089, 0.039],
  voice: 'sigh',
  rate: 1.14,
  gain: 0.098,
  breath: 3.04,
  phrase(t, beat) {
    const watch = pulse(t, -2.27, -1.52, -0.12, 0.48)
    const inhale = pulse(t, -1.12, -0.48, -0.15, 0.24)
    const slip = pulse(t, -0.43, -0.06, 0.16, 0.85)
    const catchEdge = pulse(t, 0.18, 0.77, 1.34, 2.45)
    const release = pulse(t, 0.19, 0.63, 1.4, 3.3)
    const trace = pulse(t, 0.65, 1.43, 2.25, 4.36)
    const load = Math.sin(beat)

    // The shoulders recoil while his eyes return to the edge ahead.
    return {
      fix: 0.74 * watch + 0.84 * trace,
      reach: (0.59 + 0.045 * load) * slip + 0.21 * catchEdge,
      pitch: 0.048 * slip - 0.063 * trace,
      tilt: -0.061 * slip + (0.029 + 0.005 * load) * catchEdge,
      brow: 0.25 * slip - 0.096 * catchEdge,
      breath: 0.28 * inhale - 0.25 * release,
      squint: 0.23 * catchEdge + 0.092 * trace,
      part: 0.073 * inhale + 0.31 * slip + 0.105 * release,
      startle: 0.77 * slip,
      incline: -0.033 * slip + 0.039 * catchEdge,
      blink: 0.49 * pulse(t, 1.9, 2.06, 2.12, 2.36),
    }
  },
}
