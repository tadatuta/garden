import { witness } from './watch.js'
import { period } from '../cycle.js'
import { kneePads, seatOnBank } from './ground.js'
import { person, sitterPigment } from '../people.js'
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

// The two banks behind the drapery. Turn their knees obliquely
// towards the chair, freeing the steps between the adjacent rows.
const rows = [
  [p158, 1637, 744, 1.02],
  [p159, 1782, 749, -0.24],
  [p160, 1654, 755, 0.28],
  [p161, 1767, 759, -0.71],
  [p162, 1634, 767, 0.83],
  [p163, 1784, 769, -0.45],
  [p164, 1652, 775, 0.31],
  [p165, 1766, 779, -0.71],
  [p166, 1640, 786, 0.94],
  [p167, 1782, 789, -0.54],
  [p168, 1654, 797, 0.52],
  [p169, 1767, 804, -0.93],
]
const feminine = new Set([p158, p167, p168])
export function retinue(w) {
  for (const [i, [role, u, v, angle]] of rows.entries()) {
    // Keep the old two samples per observer for the card table.
    w.r(0, 1)
    w.r(0, 1)
    const pose = ['sit', 'kneel', 'stand'][i % 3]
    const o = person(w, u, v, 1.43, angle, pose, i % 4, undefined, 0, 0, feminine.has(role))
    penitent(w, o, role, period, role.cue)
    const a = o.actor
    if (a.pose !== 'sit') a.bank = w.ground
    else {
      // Only these two witnesses compress the thigh against the bank.
      // Keep that local correction out of the shared sitting pose.
      if (a.body.feminine) sitterPigment(w, o)
      a.fitGround = () => seatOnBank(a, w.ground, a.body.feminine)
    }
    if (a.pose === 'kneel') kneePads(a, w.ground)
    a.listener = true
    witness(w, a)
  }
}
