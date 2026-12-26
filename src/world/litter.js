import { piglet } from './piglet.js'
import { litterSites } from './pasture.js'
import leader from './litter/leader.js'
import middle from './litter/middle.js'
import near from './litter/near.js'
import far from './litter/far.js'
import right from './litter/right.js'

// Append the litter after the existing procession. Its random gestures
// must not change the timing or colours of anyone on the other panels.
export function litter(w) {
  w.litter = [leader, middle, near, far, right].map((part, i) => piglet(w, litterSites[i], part))
}
