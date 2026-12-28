import { beginScene, resumeCast } from '../../src/world/identity.js'
import { westHare } from '../../src/world/westHare.js'
import { westLongbill } from '../../src/world/westLongbill.js'
import { westRed } from '../../src/world/westRed.js'
import { westRunner } from '../../src/world/westRunner.js'

// Isolated study until the people supporting the bird are in place.
// Keep the legacy phases and the hare's independent key.
export function billStudy(w) {
  beginScene(w, 'garden')
  const shift = w.cpu ? 0 : 2
  resumeCast(w, 522 + shift, 28)
  const red = westRed(w)
  const runner = westRunner(w)
  resumeCast(w, 609 + shift, 28)
  const bird = westLongbill(w)
  const hare = westHare(w, bird)
  return { red, runner, bird, hare }
}
