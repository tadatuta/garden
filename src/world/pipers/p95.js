import { pulse } from '../rig.js'

export default {
  name: 'Ведомый ибисом',
  build: [0.3, -0.63, -0.49, -0.18],
  face: [-0.34, -0.43, 0.61, 0.46, 0.24, 0.55, -0.28, -0.29],
  tones: [-0.63, 0.43, -0.47, -0.25, -0.4],
  look: 0.36,
  pitch: 0.63,
  brace: 0.42,
  lean: 0.342,
  hand: 1,
  shrug: 0.071,
  step: 0.24,
  gait: [0.153, 0.024, 0.033],
  voice: 'sigh',
  rate: 0.94,
  gain: 0.103,
  reply: 2.19,
  breath: 3.54,
  phrase(t, beat) {
    const listen = pulse(t, -2.24, -1.58, 0.74, 2.73)
    const inhale = pulse(t, -1.09, -0.37, -0.11, 0.43)
    const answer = pulse(t, -0.16, 0.22, 0.61, 1.37)
    const settle = pulse(t, 0.93, 1.51, 1.96, 3.91)
    const load = Math.sin(beat - 0.38)

    // His eyes follow the bill before he leans into the hand that leads him.
    return {
      fix: 0.83 * listen + 0.12 * answer,
      reach: 0.13 * listen + (0.47 + 0.035 * load) * answer + 0.12 * settle,
      pitch: -0.053 * listen + 0.021 * settle,
      tilt: 0.049 * listen - 0.018 * settle,
      brow: 0.17 * listen + 0.05 * inhale - 0.09 * answer,
      breath: 0.3 * inhale - 0.2 * answer - 0.043 * settle,
      squint: 0.17 * answer + 0.08 * settle,
      part: 0.074 * inhale + 0.22 * answer,
      incline: 0.014 * inhale + (0.022 + 0.003 * load) * answer - 0.016 * settle,
      blink: 0.52 * pulse(t, 1.18, 1.39, 1.43, 1.69),
    }
  },
}
