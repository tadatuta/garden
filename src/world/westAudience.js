import { westCorner } from './westCorner.js'
import { westShade } from './westShade.js'
import { westEar } from './westEar.js'
import { westCrown } from './westCrown.js'
import { westParting } from './westParting.js'
import { westBrow } from './westBrow.js'
import { westCurl } from './westCurl.js'
import { person } from './people.js'
import { westSeated } from './westSeated.js'
import { westOutstretched } from './westOutstretched.js'
import { westWitness } from './westWitness.js'

// The first two spectators sit on the grass, under the spotted dome.
// Each is registered in the former slot of a duplicate in the foreground.
const seats = {
  493: [westSeated, 471, 423, 1.18, 1.35],
  494: [westOutstretched, 460.5, 418, 1.16, 1.94],
  510: [westWitness, 469, 412, 1.16, 0.78],
  511: [westCurl, 457.375, 409.42, 1.145, 1.1],
  512: [westParting, 469.5, 402, 1.16, 1],
  513: [westBrow, 456.375, 400, 1.15, 1.15],
  517: [westShade, 447.625, 411.75, 1.145, 1.18],
  518: [westEar, 446, 402.4, 1.145, 1.2],
  519: [westCrown, 462.25, 391.5, 1.145, 1.16],
  520: [westCorner, 448.75, 392.0833333333333, 1.145, 1.15],
}
export const spectatorSlots = Object.keys(seats).map(Number)
export function spectatorKey(slot) {
  const [, u, v] = seats[slot]
  return 'garden/@' + u + ',' + v
}

// A slot is the old registration position in the light world. The full
// mesh has two additional actors earlier in the cast. Never use the slot
// to look up an actor, its voice or its animation.
export function westAudience(w, slot) {
  if (!seats[slot]) return
  const [sculpt, u, v, scale, yaw] = seats[slot]
  return sculpt(w, person(w, u, v, scale, yaw, 'sit', 1))
}
