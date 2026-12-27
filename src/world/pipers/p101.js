import { pulse } from '../rig.js'

export default {
  name: 'Оглянувшийся слушатель',
  build: [0.48, -0.39, -0.48, -0.29],
  face: [-0.42, -0.38, 0.63, 0.41, 0.31, 0.58, -0.32, 0.29],
  tones: [-0.45, 0.36, -0.38, -0.42, -0.35],
  look: 0.91,
  pitch: -0.14,
  brace: 0.33,
  lean: 0.118,
  hand: -1,
  shrug: 0.13,
  step: 3.82,
  gait: [0.146, 0.024, 0.033],
  voice: 'sigh',
  rate: 0.91,
  gain: 0.103,
  breath: 4.72,
  reply: 2.03,
  phrase(t, beat) {
    const listen = pulse(t, -2.38, -1.68, 0.9, 3.24)
    const inhale = pulse(t, -1.32, -0.38, -0.18, 0.35)
    const answer = pulse(t, -0.22, 0.43, 0.86, 2.13)
    const release = pulse(t, 1.61, 2.38, 2.89, 4.62)
    return {
      fix: 0.91 * listen,
      reach: (0.19 + 0.028 * Math.sin(beat)) * answer,
      pitch: -0.046 * listen + 0.029 * answer,
      tilt: 0.043 * listen - 0.018 * answer,
      brow: 0.16 * listen - 0.062 * answer,
      breath: 0.28 * inhale - 0.17 * answer,
      squint: 0.17 * listen + 0.081 * release,
      part: 0.077 * inhale + 0.26 * answer,
      incline: 0.022 * inhale + 0.019 * answer - 0.01 * release,
      blink: 0.46 * pulse(t, 2.63, 2.81, 2.84, 3.11),
    }
  },
}
