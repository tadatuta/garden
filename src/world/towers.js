import { wellsprings, outlets } from './wellsprings.js'
import { azureBud } from './azureBud.js'
import { thornPalace } from './thornPalace.js'
import { moonPalace } from './moonPalace.js'
import { vault } from './rosePalace.js'
import { transplant } from './art.js'
import { harp } from './instruments.js'
import { spring, treeMan } from '../wings.js'
import { riverFountain } from '../towers.js'
const peach = 0xd78076
export function towers(w) {
  transplant(w, (local) => spring(local, (...args) => w.pitSound?.(...args)), 216, 546, 1.07, 0, -10)
  riverFountain(w)
  wellsprings(w)
  outlets(w)
  transplant(w, treeMan, 1551, 524, 0.95, 0, -9)
  harp(w)
  vault(w)
  azureBud(w)
  moonPalace(w)
  thornPalace(w)
}
export { vault }
