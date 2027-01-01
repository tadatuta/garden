import { wellsprings, outlets } from './wellsprings.js'
import { azureBud } from './azureBud.js'
import { thornPalace } from './thornPalace.js'
import { moonPalace } from './moonPalace.js'
import { vault } from './rosePalace.js'
import { transplant } from './art.js'
import { spring } from '../wings.js'
import { riverFountain } from '../towers.js'
export function towers(w) {
  transplant(w, (local) => spring(local, (...args) => w.pitSound?.(...args)), 216, 546, 1.07, 0, -10)
  riverFountain(w)
  wellsprings(w)
  outlets(w)
  vault(w)
  azureBud(w)
  moonPalace(w)
  thornPalace(w)
}
export { vault }
