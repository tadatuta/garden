import { westHanger } from '../../src/world/westHanger.js'
import { westDome } from '../../src/world/westDome.js'
import { westCrawler } from '../../src/world/westCrawler.js'
import { beginScene, resumeCast } from '../../src/world/identity.js'
import { spectatorSlots, westAudience } from '../../src/world/westAudience.js'

// The world registers these people in pods and groups. Reproduce their
// phases without building the foreground.
export function westernSpectators(w) {
  beginScene(w, 'garden')
  const shift = w.cpu ? 0 : 2
  return spectatorSlots.map((slot) => {
    resumeCast(w, slot - 1 + shift, 28)
    return westAudience(w, slot)
  })
}

export function westernShow(w) {
  const seats = westernSpectators(w)
  resumeCast(w, 520 + (w.cpu ? 0 : 2), 28)
  const shell = westDome(w)
  const crawler = westCrawler(w, shell)
  const hanger = westHanger(w, shell)
  return { seats, dome: shell, crawler, hanger }
}
