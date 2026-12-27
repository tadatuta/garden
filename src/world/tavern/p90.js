import { pulse } from '../rig.js'

export default {
  name: 'Рыжий пересмешник',
  build: [0.49, -0.69, -0.68, -0.14],
  face: [-0.48, -0.63, 0.74, 0.55, 0.32, 0.86, 0.31, 0.27],
  tones: [-0.48, 0.69, 0.42, -0.53, -0.68],
  look: 0.84,
  pitch: -0.17,
  brace: 0.29,
  clutch: 0.31,
  voice: 'chuckle',
  rate: 0.96,
  gain: 0.108,
  breath: 4.62,
  handPose: [-0.08, -0.32, 0.16, -0.088, 0.067, 0.009],
  exchange(t) {
    const address = pulse(t, 0.49, 1.19, 2.41, 3.41)
    const lift = pulse(t, 0.93, 1.54, 1.96, 2.83)
    const laugh = pulse(t, 1.26, 1.59, 1.77, 2.38)
    const candle = pulse(t, 14.18, 14.83, 15.26, 16.24)
    const release = pulse(t, 15.36, 15.92, 16.08, 16.83)
    return {
      focus: t < 9 ? 'partner' : 'light',
      fix: 0.78 * address + 0.63 * candle,
      reach: 0.49 * lift,
      brow: 0.16 * address - 0.13 * candle,
      smile: 0.23 * laugh + 0.04 * address,
      squint: 0.16 * laugh + 0.23 * candle,
      tilt: -0.038 * address + 0.035 * candle,
      incline: 0.026 * lift - 0.021 * candle,
      breath: 0.21 * lift - 0.24 * laugh - 0.19 * release,
      rightCurl: 0.135 * lift + 0.073 * candle,
      part: 0.23 * laugh,
    }
  },
}
