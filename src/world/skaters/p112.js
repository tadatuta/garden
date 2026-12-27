import { pulse } from '../rig.js'

export default {
  name: 'Под синим клювом',
  build: [0.61, -0.43, 0.15, 0.51],
  face: [0.17, -0.64, 0.89, -0.13, 0.43, 0.39, -0.51, -0.58],
  tones: [-0.71, -0.39, 0.32, 0.68, 0.61],
  look: -0.79,
  pitch: -0.29,
  brace: 0.88,
  lean: 0.24,
  hand: -1,
  shrug: 0.39,
  step: 4.87,
  push: [0.094, 0.087, 0.041],
  voice: 'groan',
  rate: 0.82,
  gain: 0.095,
  breath: 3.27,
  phrase(t, beat) {
    const track = pulse(t, -2.28, -1.53, 0.31, 2.16)
    const intake = pulse(t, -1.26, -0.49, -0.22, 0.13)
    const slip = pulse(t, -0.51, -0.18, 0.1, 0.72)
    const groan = pulse(t, -0.06, 0.34, 0.97, 2.22)
    const settle = pulse(t, 0.54, 1.22, 1.92, 4.46)
    const loaded = Math.sin(beat + 0.28)

    // He holds the ice edge in sight, lifts one shoulder as the blade slips, then lets out the held breath.
    return {
      fix: 0.87 * track + 0.08 * settle,
      reach: 0.11 * track + (0.51 - 0.048 * loaded) * slip + 0.16 * settle,
      pitch: 0.025 * track - 0.038 * slip + 0.018 * settle,
      tilt: -0.043 * slip + 0.026 * settle,
      brow: 0.08 * track + 0.18 * slip - 0.12 * groan,
      breath: 0.32 * intake - 0.28 * groan - 0.04 * settle,
      squint: 0.08 * track + 0.18 * groan + 0.068 * settle,
      part: 0.054 * intake + 0.31 * groan,
      startle: 0.59 * slip,
      incline: (0.03 - 0.004 * loaded) * slip - 0.017 * settle,
      blink: 0.45 * pulse(t, 1.15, 1.33, 1.39, 1.63),
    }
  },
}
