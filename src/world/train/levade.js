import { clearForefoot } from '../footing.js'
import { Matrix4 } from 'three'
import { pivot, pulse } from '../rig.js'
import { bough, react } from './bough.js'

// The first held pose straddles the loop. Bring all four horses to
// the walk, then halt while the white animal balances on its haunches.
const round = 26.4
export function settle(t) {
  const u = (t + 3) % round
  return pulse(u, 1.66, 2.42, 3.84, 4.56) + pulse(u, 9.08, 9.91, 11.41, 12.2)
}
export function raised(t) {
  const u = (t + 3) % round
  return pulse(u, 2.43, 2.9, 3.16, 3.81) + pulse(u, 9.92, 10.54, 10.77, 11.36)
}
export function white(m, beast) {
  bough(m, beast)
  beast.rearing = raised
}
const arc = new Matrix4()
const planted = [new Matrix4(), new Matrix4(), new Matrix4()]
export function rear(a, t) {
  react(a, t)
  const w = raised(t)
  if (!w) return
  const { b } = a
  // Rotate the barrel, rider and poll about the two hip sockets.
  // Leave both hind feet on the actual tilted contact planes.
  pivot(arc, b[0], [-0.696, 1.263, 0], 0, 0, 0.239 * w, -0.042 * w, -0.051 * w)
  for (let i = 1; i <= 26; i++) if (i < 12 || i > 23) b[i].premultiply(arc)
  for (const foot of a.beast.feet) {
    const { i, d, hind, z } = foot
    if (hind) continue
    for (let j = 0; j < 3; j++) planted[j].copy(b[i + j])
    const beat = d * 0.062 * Math.sin(t * 6.53)
    // Fold at the carpus before the shoulder completes its upward
    // swing. The two pasterns return to the soil a fraction apart.
    const fold = w * (0.661 + 0.082 * d + beat) + 0.37 * w * (1 - w)
    pivot(b[i], b[1], [0.624, 1.184, z], 0, 0.029 * w * d, (1.253 + 0.029 * d + beat) * w)
    pivot(b[i + 1], b[i], [0.618, 0.619, z], 0, 0, -fold)
    pivot(b[i + 2], b[i + 1], [0.659, 0.171, z], 0, 0, -0.834 * w)
    // Restore the exact pitch and roll of the planted hoof in the last
    // few centimetres of the descent. Only blend near the rest pose.
    if (w < 0.18)
      for (let j = 0; j < 3; j++) {
        const from = planted[j].elements,
          to = b[i + j].elements
        for (let k = 0; k < 16; k++) to[k] = from[k] + ((to[k] - from[k]) * w) / 0.18
      }
    clearForefoot(a, foot)
  }
}
