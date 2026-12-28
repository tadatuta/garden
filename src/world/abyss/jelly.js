import { MathUtils } from 'three'

const { smootherstep } = MathUtils
// Step response of a damped spring, sampled from time rather than integrated
// per frame. Zero displacement and speed at impulse, rest before the seam.
function ring(t, frequency, damping) {
  if (t <= 0 || t >= 3.2) return 0
  return (
    Math.sin(frequency * t) *
    Math.exp(-damping * t) *
    smootherstep(t, 0, 0.11) *
    (1 - smootherstep(t, 2.2, 3.2))
  )
}
export function jelly(t) {
  // Above the second falling body the emptied sac retracts into the seat.
  // The leading feet of the next pair follow a fresh lobe, then its neck
  // swells again as the second weight settles. Leave the rim in the rebate.
  const fill = 1 - smootherstep(t, 20.37, 21.86) + smootherstep(t, 22.28, 23.99)
  const follow = smootherstep(t, 22.28, 23.78)
  const hollow = smootherstep(t, 20.37, 21.86) * (1 - follow)
  const bounce =
    0.069 * ring(t - 15.91, 8, 1.64) +
    0.088 * ring(t - 19.96, 7.3, 1.39) +
    0.107 * ring(t - 23.72, 7.6, 1.58) +
    0.054 * ring(t - 26.41, 9, 1.73)
  const roll =
    0.083 * ring(t - 15.33, 6.24, 1.07) -
    0.114 * ring(t - 19.55, 7, 1.4) +
    0.088 * ring(t - 23.43, 5.83, 1.21) -
    0.074 * ring(t - 26.23, 7.85, 1.59)
  const rest = 1 - smootherstep(t, 27.16, 28)
  return { fill, hollow, bounce: bounce * rest, roll: roll * rest }
}
