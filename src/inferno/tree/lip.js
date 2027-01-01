import { color } from '../../paint.js'
import { rings } from '../../world/sculpt.js'

// The lower fragment of the white shell folds back under the tavern.
// A level break in the centre bears the observer's elbow and fingers.
// Each cross section runs from the inner brown membrane to the outer lip.
export function lip(m) {
  const stone = color(0xdfcfac),
    ochre = color(0x836138)
  const path = [
    [5.845, 6.173, 1],
    [5.86, 6.173, 0.6],
    [6.114, 6.173, 0.25],
    [6.16, 6.173, 0.12],
    [6.165, 6.142, 0.18],
    [6.143, 6.083, 0.09],
    [6.044, 5.946, 0.11],
    [5.766, 5.719, 0.16],
    [5.287, 5.461, 0.24],
    [4.15, 5.182, 0.39],
    [2.013, 5.011, 0.5],
    [1.93, 5.4, 0.64],
    [3.85, 5.61, 0.85],
    [5.32, 5.752, 0.92],
    [5.83, 5.936, 0.9],
    [5.844, 6.135, 0.8],
  ]
  const sides = path.length
  rings(
    m,
    113,
    sides,
    (i, a) => {
      const u = (i - 56) / 56,
        x = -0.72 + 3.17 * u
      const [z, y] = path[Math.round((a * sides) / (2 * Math.PI))]
      const turn = Math.max(0, Math.abs(u) - 0.356) / 0.644
      const chip = 0.061 * Math.sin(32 * x) + 0.025 * Math.sin(81 * x)
      return [
        x,
        y + turn * turn * ((u < 0 ? 0.37 : 1.34) + chip),
        z - (z - 1.64) * Math.pow(turn, 2) * 0.674,
      ]
    },
    (x, y, z, k) => {
      const stain = 0.053 * Math.sin(36 * x + 4 * z) + 0.032 * Math.cos(148 * x + 23 * y)
      return stone
        .clone()
        .lerp(ochre, path[k % sides][2])
        .multiplyScalar(0.93 + stain + 0.05 * Math.sin(z * 9))
    }
  )
  // A void under the floorboards opens into the shell behind the jacket.
  m.oval([-0.62, 5.96, 5.038], [1.86, 0.39, 0.481], 0x201513, [], 24)
  // Rolled edge of the left niche behind the serving figure and the cask.
  const back = [
    [-2.24, 5.11, 1.88],
    [-3.74, 5.56, 2.12],
    [-5.11, 6.07, 2.48],
    [-6.07, 6.68, 2.71],
    [-6.26, 7.24, 2.56],
    [-6.08, 7.95, 2.45],
    [-5.47, 8.68, 2.37],
    [-4.31, 9.36, 2.44],
    [-2.56, 9.96, 2.36],
    [-1.04, 10.36, 1.31],
  ]
  const f = [0, 0.15, 0.65, 0.927, 0.99, 1, 1, 0.98, 0.941, 0.86, 0.41, 0]
  const depth = [-0.94, -0.81, -0.06, 0.61, 1.19, 1.49, 1.55, 1.2, 0.35, -0.035, -0.32, -0.39]
  rings(
    m,
    f.length,
    100,
    (j, a) => {
      const t = (a * back.length) / (Math.PI * 2),
        i = Math.floor(t),
        d = t - i
      const [x, y, z] = back[i].map((v, k) => v + (back[(i + 1) % back.length][k] - v) * d)
      return [
        -2.66 + (x + 2.66) * f[j],
        7.63 + (y - 7.63) * f[j],
        2.34 + (z - 2.34) * f[j] + depth[j] + f[j] * 0.036 * Math.sin(17 * a),
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / 100)
      return stone
        .clone()
        .lerp(ochre, [0.43, 0.32, 0.17, 0.096, 0.12, 0.05, 0.2, 0.4, 0.63, 0.78, 0.9, 1][row])
        .multiplyScalar(0.88 + 0.063 * Math.sin(x * 28 + 18 * y) + 0.037 * Math.cos(79 * y + 11 * z))
    }
  )
}
