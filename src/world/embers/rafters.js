import { ladderShadow } from './ladderShadow.js'
import { footlight } from './footlight.js'
import { sleeve } from './sleeve.js'
import { climber } from './climber.js'
import { loft, landing } from './loft.js'
import { staffBeam } from './staffBeam.js'
import { ledgeWatch } from './ledgeWatch.js'
import { sillWatch } from './sillWatch.js'
import { crossings } from '../skyline.js'
import { westBeam } from './westBeam.js'
import { paleBeam } from './paleBeam.js'
import { eastBeam } from './eastBeam.js'

// The crowds on the stone arch pass below. Preserve their order, voices,
// and motion by giving the roof figures independent keys and no patrols.
// These figures are under a metre high. Locate each near-field sound
// on the actual model, independently of its local sculpting units.
function sound(a, name, period, at, pitch, height) {
  const g = a.o.geometry
  if (!g.boundingBox) g.computeBoundingBox()
  const { min, max } = g.boundingBox
  a.breathSource = {
    anchor: a.o,
    point: [(min.x + max.x) / 2, min.y + (max.y - min.y) * height, (min.z + max.z) / 2],
    name,
    cue: [period, at],
    pitch,
    gain: 0.053,
  }
}
export function rafters(w) {
  sound(westBeam(w, crossings[0]), 'sigh', 16, 4.23, 0.96, 0.81)
  sound(paleBeam(w, crossings[1]), 'brush', 21, 6.43, 1.09, 0.06)
  sound(eastBeam(w, crossings[1]), 'huff', 21, 7.24, 0.93, 0.86)
  sound(sillWatch(w, crossings[2]), 'sigh', 18, 7.68, 1.08, 0.84)
  sound(ledgeWatch(w, crossings[2]), 'huff', 18, 13.91, 1.01, 0.83)
  sound(staffBeam(w, crossings[2]), 'creak', 18, 6.82, 1.14, 0.18)
}

// At the foot of the ladder the onlookers turn in succession. The
// upper figure has its own rhythm and does not mirror them each time.
export function loftFigures(w, gable) {
  const high = climber(w, gable, landing(true), loft.b)
  sound(high, 'sigh', 17, 5.72, 0.91, 0.8)

  function low(build, x, z) {
    const foot = landing(false)
    foot.x += x * loft.b
    foot.z += z * loft.b
    return build(w, gable, foot, loft.b)
  }
  sound(low(footlight, -0.28, 0.114), 'huff', 19, 3.32, 1.13, 0.86)
  sound(low(sleeve, -0.548, 0.092), 'sigh', 19, 4.49, 0.95, 0.83)
  sound(low(ladderShadow, -0.967, 0.061), 'sigh', 19, 6.36, 0.85, 0.87)
}
