import { reedBeast } from './reedBeast.js'
import { reedKeeper } from './reedKeeper.js'
import { coalPan } from './coalPan.js'
import { reedArms } from './reedArms.js'
import { trumpet } from './trumpet.js'
import { reedFold } from './reedFold.js'
import { reedEars } from './reedEars.js'
import { reedPlayer } from './reedPlayer.js'

export function reedCourt(w) {
  const parent = w.resonators.reed.parent
  trumpet(w, parent)
  reedPlayer(w, parent)
  coalPan(w, parent)
  const under = reedFold(w, parent)
  const listener = reedEars(w, parent)
  const captive = reedArms(w, parent)
  reedKeeper(w, parent, captive)
  reedBeast(w, parent)
  captive.actor.breathSource = {
    anchor: w.resonators.armsBreath,
    name: 'groan',
    cue: [9.6, 6.9],
    pitch: 0.83,
    gain: 0.097,
  }
  under.actor.breathSource = {
    anchor: w.resonators.foldBreath,
    name: 'groan',
    cue: [9.6, 3.65],
    pitch: 0.93,
    gain: 0.107,
  }
  listener.actor.breathSource = {
    anchor: w.resonators.earsBreath,
    name: 'sigh',
    cue: [9.6, 4.85],
    pitch: 1.13,
    gain: 0.119,
  }
}
