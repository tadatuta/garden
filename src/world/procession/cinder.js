import { Group } from 'three'
import { X, Z } from '../map.js'
import { accents } from '../chorus.js'
import { coal } from './coal.js'
import { copperBend } from './copperBend.js'
import { emberRider } from './emberRider.js'
import { farRein } from './rein.js'

export function cinder(w) {
  const root = new Group()
  root.name = 'Последний всадник на мосту'
  root.position.set(X(1569), 1.565, Z(225) + 0.245)
  w.scene.add(root)
  const horse = coal(w, root)
  const rider = emberRider(w, root)
  const walker = copperBend(w, root)
  walker.root.position.set(-1.76, 0, 0.248)
  const { mouth, voiceCue, harness, harnessCue, bits } = horse.userData
  const rein = farRein(w, root, bits[0], rider.rein, 0.855, 1514)
  for (const [name, at, [period, mark]] of [
    ['emberGrunt', rider.mouth, rider.cue],
    ['emberCuff', rider.metal, rider.metalCue],
    ['coalLeather', harness, harnessCue],
    ['coalSnort', mouth, voiceCue],
    ['copperCry', walker.mouth, walker.cue],
    ['copperPalm', walker.hand, walker.gesture],
  ])
    w.animate.push(accents(w, name, at, period, [mark], [0, 0, 0]))
  return { root, horse, rider, walker, rein }
}
