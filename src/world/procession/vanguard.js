import { farRein } from './rein.js'
import { Group } from 'three'
import { X, Z } from '../map.js'
import { accents } from '../chorus.js'
import { pointing } from './pointing.js'
import { silverBrow } from './silverBrow.js'
import { longEars } from './longEars.js'

// On the panel the silver figure overlaps the rump. Give the attendant
// the outer strip of paving, just in front of the animal's folded tail.
export function vanguard(w) {
  const root = new Group()
  root.name = 'На ближнем краю моста'
  root.position.set(X(1465), 1.565, Z(225) + 0.32)
  w.scene.add(root)
  const companion = new Group()
  companion.position.set(0.8, 0, 0.3)
  root.add(companion)
  const mount = longEars(w, root)
  const rider = pointing(w, root)
  const walker = silverBrow(w, companion)
  const rein = farRein(w, root, mount.userData.bits[0], rider.rein)
  // Interleave the three responses with the shaft and snort on the
  // left approach. Leave a little air before the column draws breath.
  const {
    voiceCue: [period, bray],
    mouth,
    ears,
  } = mount.userData
  for (const [event, at, mark] of [
    ['fingerCall', rider.mouth, 9.1],
    ['shortBray', mouth, bray],
    ['silverCuff', walker.hand, 12.56],
    ['silverHuff', walker.mouth, 12.8],
    ['earBrush', ears[1], 15.45],
  ])
    w.animate.push(accents(w, event, at, period, [mark], [0, 0, 0]))
  return { root, mount, rider, walker, rein }
}
