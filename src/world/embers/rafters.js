import { staffBeam } from './staffBeam.js'
import { ledgeWatch } from './ledgeWatch.js'
import { sillWatch } from './sillWatch.js'
import { crossings } from '../skyline.js'
import { westBeam } from './westBeam.js'
import { paleBeam } from './paleBeam.js'
import { eastBeam } from './eastBeam.js'

// The crowds on the stone arch pass below. Preserve their order, voices,
// and motion by giving the roof figures independent keys and no patrols.
export function rafters(w) {
  westBeam(w, crossings[0])
  paleBeam(w, crossings[1])
  eastBeam(w, crossings[1])
  sillWatch(w, crossings[2])
  ledgeWatch(w, crossings[2])
  staffBeam(w, crossings[2])
}
