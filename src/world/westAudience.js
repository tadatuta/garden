import { westParting } from './westParting.js'
import { westBrow } from './westBrow.js'
import { westCurl } from './westCurl.js'
import { person } from './people.js'
import { westSeated } from './westSeated.js'
import { westOutstretched } from './westOutstretched.js'
import { westWitness } from './westWitness.js'

// The first two spectators sit on the grass, under the spotted dome.
// Each is registered in the former slot of a duplicate in the foreground.
const seats = [
  [westSeated, 471, 423, 1.18, 1.35],
  [westOutstretched, 460.5, 418, 1.16, 1.94],
  [westWitness, 469, 412, 1.16, 0.78],
  [westCurl, 457.375, 409.42, 1.145, 1.1],
  [westParting, 469.5, 402, 1.16, 1],
  [westBrow, 456.375, 400, 1.15, 1.15],
]
export function westAudience(w, index) {
  const [sculpt, u, v, scale, yaw] = seats[index]
  return sculpt(w, person(w, u, v, scale, yaw, 'sit', 1))
}
