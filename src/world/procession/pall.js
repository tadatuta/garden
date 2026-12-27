import { Group } from 'three'
import { X, Z } from '../map.js'
import { accents } from '../chorus.js'
import { gilded } from './gilded.js'
import { halfMoon } from './halfMoon.js'
import { peak } from './peak.js'
import { train } from './train.js'

// The olive stroke crosses the two dark silhouettes at waist height.
// Let the pair look over the cloth without putting their hands through it.
export function pall(w) {
  const root = new Group()
  root.name = 'Между двумя всадниками'
  root.position.set(X(1492), 1.565, Z(225))
  w.scene.add(root)
  const bearer = gilded(w, root)
  bearer.root.position.set(-0.704, 0, 0.386)
  const face = halfMoon(w, root)
  face.root.position.set(-0.116, 0, 0.066)
  const crest = peak(w, root)
  crest.root.position.set(0.449, 0, 0.096)
  const drape = train(w, root, bearer.clasp)
  for (const [key, o, [period, mark]] of [
    ['giltBreath', bearer.mouth, bearer.cue],
    ['giltPalm', bearer.hand, bearer.gesture],
    ['moonWrist', face.hand, face.gesture],
    ['moonGroan', face.mouth, face.cue],
    ['trainFold', drape.edge, [21.8, 3.57]],
    ['peakClink', crest.glint, crest.gesture],
    ['peakBreath', crest.mouth, crest.cue],
  ])
    w.animate.push(accents(w, key, o, period, [mark], [0, 0, 0]))
  return { root, bearer, face, crest, drape }
}
