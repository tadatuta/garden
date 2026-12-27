import { Group } from 'three'
import { X, Z } from '../map.js'
import { accents } from '../chorus.js'
import { goldLean } from './goldLean.js'

export function glimmer(w) {
  // A narrow strip of deck between the lowered muzzle and the parapet.
  const parent = new Group()
  parent.name = 'Золотой профиль у камня'
  parent.position.set(X(1558.5), 1.565, Z(225) + 0.685)
  w.scene.add(parent)
  const figure = goldLean(w, parent)
  for (const [name, at, [period, mark]] of [
    ['goldBreath', figure.mouth, figure.cue],
    ['goldPalm', figure.hand, figure.gesture],
  ])
    w.animate.push(accents(w, name, at, period, [mark], [0, 0, 0]))
  return figure
}
