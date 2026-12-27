import { pulse } from '../rig.js'

export default {
  name: 'Вздрогнувший от звона струн',
  build: [0.43, -0.16, 0.32, -0.24],
  face: [0.29, 0.39, 0.79, -0.29, 0.53, 0.29, 0.47, -0.42],
  tones: [-0.4, 0.54, 0.25, 0.85, 0.37],
  look: -0.58,
  pitch: -0.4,
  brace: 0.92,
  lean: 0.11,
  hand: 1,
  shrug: 0.43,
  step: 2.83,
  push: [0.103, 0.092, 0.033],
  voice: 'sigh',
  rate: 1.19,
  gain: 0.096,
  breath: 2.68,
  phrase(t, beat) {
    const watch = pulse(t, -2.28, -1.38, -0.49, 0.32)
    const flinch = pulse(t, -0.55, -0.24, -0.08, 0.64)
    const sigh = pulse(t, -0.04, 0.31, 0.57, 1.46)
    const recover = pulse(t, 0.26, 0.92, 1.54, 4.13)
    const edge = Math.sin(beat)

    // At the ring of the strings his shoulder jerks up. He catches the
    // next edge and follows the cut ahead of the bearing blade.
    return {
      fix: 0.71 * watch + 0.17 * flinch + 0.76 * recover,
      reach: 0.12 * watch + (0.49 + 0.038 * edge) * flinch + 0.27 * recover,
      pitch: 0.038 * flinch - 0.067 * recover,
      tilt: -0.053 * flinch + (0.02 + 0.009 * edge) * recover,
      brow: 0.27 * flinch - 0.082 * recover,
      breath: 0.28 * flinch - 0.3 * sigh,
      squint: 0.21 * recover,
      part: 0.12 * flinch + 0.3 * sigh,
      startle: 0.68 * flinch,
      incline: -0.024 * flinch + 0.033 * recover,
      blink: 0.56 * pulse(t, 0.44, 0.65, 0.72, 1.02),
    }
  },
}
