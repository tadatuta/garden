import { leafFolds } from './leafFolds.js'
import { leafGrin } from './leafGrin.js'
import { leafBook } from './leafBook.js'
import { leafTilt } from './leafTilt.js'
import { leafSable } from './leafSable.js'
import { Vector3 } from 'three'
import { leafFinger } from './leafFinger.js'
import { leafProfile } from './leafProfile.js'

export function leafChoir(w) {
  const parent = w.resonators.folio.parent
  parent.updateWorldMatrix(true, false)
  const reader = leafFinger(w, parent)
  const profile = leafProfile(w, parent)
  const beast = leafSable(w, parent, reader)
  const carrier = leafTilt(w, parent)
  const folded = leafFolds(w, parent)
  leafGrin(w, parent)
  leafBook(
    w,
    parent,
    carrier.getObjectByName('Макушка под книгой'),
    beast.getObjectByName('Опора переплёта')
  )
  function breath(o, anchor, name, at, pitch, gain) {
    o.actor.breathSource = { anchor: w.resonators[anchor], name, cue: [7.2, at], pitch, gain }
  }
  breath(reader, 'readerBreath', 'groan', 2.6, 1.14, 0.091)
  breath(profile, 'profileCry', 'sigh', 3.36, 1.34, 0.092)
  breath(carrier, 'tiltBreath', 'groan', 4.12, 0.76, 0.083)
  breath(folded, 'foldsCry', 'groan', 6.56, 1.26, 0.097)
  for (const [x, z, r] of [
    [1.93, -0.3, 0.255],
    [2.84, -0.68, 0.28],
    [2.06, -0.95, 0.24],
    [1.45, -1.17, 0.24],
    [0.84, -1.34, 0.22],
    [2.79, -1.79, 0.32],
  ]) {
    const p = parent.localToWorld(new Vector3(x, 0, z))
    w.block(p.x, p.z, r)
  }
}
