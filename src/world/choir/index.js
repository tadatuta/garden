import { stature } from '../stature.js'
import { attend } from './response.js'
import { seatOnBank, kneePads } from '../retinue/ground.js'
import { person } from '../people.js'
import { penitent } from '../costume.js'
import p118 from './p118.js'
import p119 from './p119.js'
import p120 from './p120.js'
import p121 from './p121.js'
import p122 from './p122.js'
import p123 from './p123.js'
import p124 from './p124.js'
import p125 from './p125.js'
import p126 from './p126.js'
import p127 from './p127.js'
import p128 from './p128.js'
import p129 from './p129.js'
import p130 from './p130.js'
import p131 from './p131.js'
import p132 from './p132.js'
import p133 from './p133.js'
import p134 from './p134.js'
import p135 from './p135.js'
import p136 from './p136.js'
import p137 from './p137.js'
import p138 from './p138.js'
import p139 from './p139.js'
import p140 from './p140.js'
import p141 from './p141.js'
import p142 from './p142.js'
import p143 from './p143.js'
import p144 from './p144.js'
import p145 from './p145.js'

// Figure, position on the unfolded panel, stance, height, model,
// angle towards the instrument, delay after a particular stroke.
// The back row opens out to allow seated legs and raised hands.
const rows = [
  [p118, 1569, 746, 'bend', 1.3, 0, 1.09, 1.39],
  [p119, 1500, 775, 'stand', 1.44, 1, -0.66, 2.81],
  [p120, 1504, 714, 'sit', 1.43, 2, -0.72, 5.42],
  [p121, 1468, 773, 'reach', 1.52, 3, -1.07, 7.66],
  [p122, 1403, 694, 'kneel', 1.26, 4, 0.36, 9.94],
  [p123, 1612, 685, 'open', 1.21, 0, -0.32, 12.34],
  [p124, 1618, 788, 'bend', 1.33, 1, -2.31, 14.61],
  [p125, 1399, 720, 'stand', 1.19, 2, 0.71, 17.14],
  [p126, 1573, 763, 'sit', 1.25, 3, 0.45, 19.64],
  [p127, 1485, 726, 'reach', 1.45, 4, -1.25, 21.87],
  [p128, 1508, 681, 'kneel', 1.39, 0, -0.45, 24.21],
  [p129, 1446, 779, 'bend', 1.48, 2, -1.67, 26.92],
  [p130, 1597, 708, 'stand', 1.32, 3, -0.49, 28.98],
  [p131, 1428, 668, 'sit', 1.5, 4, 0.22, 31.52],
  [p132, 1456, 712, 'reach', 1.42, 0, 0.49, 2.73],
  [p133, 1473, 687, 'kneel', 1.48, 1, 0.15, 5.07],
  [p134, 1618, 761, 'open', 1.33, 2, -0.23, 6.24],
  [p135, 1417, 728, 'bend', 1.61, 3, 0.22, 9.93],
  [p136, 1565, 716, 'stand', 1.1, 4, -0.19, 12.61],
  [p137, 1481, 666, 'sit', 1.33, 0, 0.55, 14.92],
  [p138, 1544, 672, 'reach', 1.55, 1, 0.32, 17.34],
  [p139, 1461, 753, 'kneel', 1.47, 2, 2.72, 19.54],
  [p140, 1479, 804, 'open', 1.14, 3, 2.27, 22.16],
  [p141, 1450, 663, 'bend', 1.35, 4, -0.67, 24.35],
  [p142, 1444, 757, 'stand', 1.06, 0, 1.24, 26.75],
  [p143, 1490, 690, 'sit', 1.34, 1, 0.51, 29.23],
  [p144, 1462, 791, 'reach', 1.24, 2, -1.62, 31.64],
  [p145, 1485, 777, 'kneel', 1.58, 3, -0.51, 33.04],
]

const feminine = new Set([p123, p133, p134, p138, p143])
export function listeners(w) {
  // The original scatter shares a generator with the table and garden.
  // Advance over its samples without letting detail level change the choir.
  for (let i = 0; i < 29; i++) {
    const u = w.r(1390, 1620),
      v = w.r(660, 792)
    if (Math.abs(u - 1540) < 32 && Math.abs(v - 758) < 31) continue
    w.r(0.98, 1.62)
    w.r(-3, 3)
  }
  const singers = new Map()
  for (const [role, u, v, pose, size, k, angle, at] of rows) {
    const o = person(
      w,
      u,
      v,
      stature(size, 1.06, 1.61),
      angle,
      pose,
      k,
      undefined,
      0,
      0,
      feminine.has(role)
    )
    // Seven bars of the 4.8 second drum pattern, or fourteen rings.
    penitent(w, o, role, 33.6, at)
    const a = o.actor
    a.listener = true
    if (pose !== 'sit') a.bank = w.ground
    else a.fitGround = () => seatOnBank(a, w.ground)
    if (pose === 'kneel') kneePads(a, w.ground)
    attend(w, a)
    singers.set(role, a)
  }
  // When the cue comes from behind, follow the response of a visible
  // neighbour or look down to the page rather than twisting the neck.
  for (const [from, to] of [
    [p120, p127],
    [p121, p129],
    [p127, p132],
    [p134, p124],
    [p139, p127],
    [p141, p131],
  ])
    singers.get(from).focusTarget = singers.get(to)
  const page = w.resonators.folio.getWorldPosition(w.resonators.folio.position.clone())
  for (const role of [p129, p144]) singers.get(role).focusTarget = page
}
