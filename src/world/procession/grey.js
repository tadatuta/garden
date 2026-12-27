import { Group } from 'three'
import { X, Z } from '../map.js'
import { accents } from '../chorus.js'
import { amberBend } from './amberBend.js'
import { argent } from './argent.js'
import { dapple } from './dapple.js'
import { farRein } from './rein.js'

export function grey(w) {
  const root = new Group()
  root.name = 'Над светлым краем арки'
  root.position.set(X(1515), 1.565, Z(225) + 0.36)
  w.scene.add(root)
  const horse = dapple(w, root)
  const rider = argent(w, root)
  const walker = amberBend(w, root)
  walker.root.position.set(1.27, 0, 0.15)
  const { mouth, voiceCue, harness, harnessCue, bits } = horse.userData
  const rein = farRein(w, root, bits[0], rider.rein, 0.78, 1491)
  for (const [name, at, [period, mark]] of [
    ['argentBreath', rider.mouth, rider.cue],
    ['vambrace', rider.metal, rider.metalCue],
    ['bitRing', harness, harnessCue],
    ['greyBreath', mouth, voiceCue],
    ['amberTouch', walker.hand, walker.gesture],
    ['amberBreath', walker.mouth, walker.cue],
  ])
    w.animate.push(accents(w, name, at, period, [mark], [0, 0, 0]))
  return { root, horse, rider, walker, rein }
}
