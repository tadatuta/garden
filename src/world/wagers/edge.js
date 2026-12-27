import { accents } from '../chorus.js'
import { crest } from './crest.js'
import { olive } from './olive.js'
import { trestle } from './trestle.js'
import { skewer } from './skewer.js'

export function edge(w, table) {
  const root = trestle(w, table)
  const point = skewer(w, root)
  const left = crest(w, root)
  left.position.y += 0.0001
  const right = olive(w, root)
  // Two animals hear the same catches. The nearer one tenses
  // its forearm, the one facing away listens and answers later.
  const cue = (name, source, ...beats) => w.animate.push(accents(w, name, source, 21, beats, [0, 0, 0]))
  cue('snuffle', left.userData.mouth, 0.922, 12.615)
  cue('bristle', left.userData.ear, 3.098, 13.944)
  cue('rasp', right.userData.mouth, 5.886, 15.756)
  cue('prick', right.userData.grip, 1.157, 12.934)
  return { root, point, left, right }
}
