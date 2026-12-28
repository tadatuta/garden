import { beginScene, resumeCast } from '../../src/world/identity.js'
import { westAudience } from '../../src/world/westAudience.js'

// The world registers these people in two legacy slots in pods and
// four in groups. Reproduce their phases without building the foreground.
export function westernSpectators(w) {
  beginScene(w, 'garden')
  const shift = w.cpu ? 0 : 2
  return [493, 494, 510, 511, 512, 513].map((slot, i) => {
    resumeCast(w, slot - 1 + shift, 28)
    const o = westAudience(w, i)
    if (o.actor.id !== slot + shift) throw Error('Unexpected spectator phase ' + o.actor.key)
    return o
  })
}
