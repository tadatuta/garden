import { witness } from './watch.js'
import { period } from '../cycle.js'
import { kneePads, seatOnBank } from './ground.js'
import { person } from '../people.js'
import { penitent } from '../costume.js'
import p158 from './p158.js'
import p159 from './p159.js'
import p160 from './p160.js'
import p161 from './p161.js'
import p162 from './p162.js'
import p163 from './p163.js'
import p164 from './p164.js'
import p165 from './p165.js'
import p166 from './p166.js'
import p167 from './p167.js'
import p168 from './p168.js'
import p169 from './p169.js'

// Keep the atlas anchors and actor keys. The last pair is the actual
// footprint in metres about the seat. Its drapes are only 2.6 m wide
// on each side. Lower faces sit in the openings between standing ones.
const rows = [
  [p158, 1637, 744, 0.73, -3.84, -1.52],
  [p159, 1782, 749, -0.81, 2.18, -2.57],
  [p160, 1654, 755, 0.38, -2.35, -2.33],
  [p161, 1767, 759, -0.41, 3.33, -1.04],
  [p162, 1634, 767, 1.13, -3.68, -0.25],
  [p163, 1784, 769, -0.48, 3.17, -3.38],
  [p164, 1652, 775, 0.43, -1.24, -2.69],
  [p165, 1766, 779, -0.62, 1.12, -2.43],
  [p166, 1640, 786, 0.97, -3.27, -2.66],
  [p167, 1782, 789, -0.51, 4.12, -1.63],
  [p168, 1654, 797, 0.57, -2.85, -1.17],
  [p169, 1767, 804, -0.82, 2.98, -1.96],
]
const feminine = new Set([p158, p167, p168])
export function retinue(w) {
  for (const [i, [role, u, v, angle, x, z]] of rows.entries()) {
    // Keep the old two samples per observer for the card table.
    w.r(0, 1)
    w.r(0, 1)
    const pose = ['sit', 'kneel', 'stand'][i % 3]
    const o = person(
      w,
      u,
      v,
      0.996 + 0.048 * Math.sin(i * 2.1),
      angle,
      pose,
      i % 4,
      undefined,
      0,
      0,
      feminine.has(role)
    )
    penitent(w, o, role, period, role.cue)
    const a = o.actor
    if (a.pose !== 'sit') a.bank = w.ground
    else a.fitGround = () => seatOnBank(a, w.ground)
    if (a.pose === 'kneel') kneePads(a, w.ground)
    a.court = { x, z }
    a.listener = true
    witness(w, a)
  }
}
