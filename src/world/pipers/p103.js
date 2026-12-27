import { pulse } from '../rig.js'

export default {
  name: 'Тень звонаря',
  build: [0.72, 0.25, -0.14, 0.56],
  face: [0.42, 0.53, 0.58, -0.28, -0.64, 0.38, 0.43, -0.52],
  tones: [-0.21, -0.37, 0.62, -0.29, -0.15],
  look: 0.47,
  pitch: -0.35,
  brace: 0.77,
  lean: 0.193,
  hand: 1,
  shrug: 0.27,
  step: 4.37,
  gait: [0.132, 0.021, 0.026],
  voice: 'groan',
  rate: 0.81,
  gain: 0.094,
  breath: 4.86,
  reply: 2.16,
  phrase(t, beat) {
    const listen = pulse(t, -2.38, -1.89, 1.28, 3.51)
    // The clapper strikes 0.44 s after the frog starts its call.
    const ring = pulse(t, -1.92, -1.72, -1.64, -1.23)
    const inhale = pulse(t, -1.24, -0.38, -0.11, 0.29)
    const answer = pulse(t, -0.23, 0.37, 0.93, 2.21)
    const settle = pulse(t, 1.36, 2.23, 2.92, 4.67)
    return {
      fix: 0.89 * listen + 0.1 * answer,
      reach: 0.09 * inhale + (0.42 + 0.026 * Math.sin(beat - 0.62)) * answer,
      pitch: -0.049 * listen + 0.057 * ring + 0.024 * settle,
      tilt: 0.047 * listen - 0.032 * answer,
      brow: 0.19 * ring + 0.065 * inhale - 0.12 * answer,
      breath: 0.29 * inhale - 0.22 * answer - 0.036 * settle,
      squint: 0.19 * ring + 0.13 * answer + 0.055 * settle,
      smile: -0.093 * answer,
      part: 0.067 * inhale + 0.3 * answer,
      incline: -0.027 * ring + 0.012 * inhale + 0.023 * answer - 0.012 * settle,
      blink: 0.43 * ring + 0.49 * pulse(t, 2.47, 2.7, 2.74, 3.05),
    }
  },
}
