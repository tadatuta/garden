import { Group } from 'three'
import { accents } from '../chorus.js'
import { sluice } from './sluice.js'
import { longtail } from './longtail.js'
import { poleman } from './poleman.js'
import { puller } from './puller.js'

export function westBank(w) {
  const { bank, pier, wheel } = sluice(w)
  const mount = new Group()
  mount.position.y = 1.565
  bank.add(mount)
  const leader = new Group()
  leader.position.set(-1.46, 1.565, 0.16)
  bank.add(leader)
  const beast = longtail(w, mount)
  const horseman = poleman(w, mount)
  const guide = puller(w, leader)
  // The small figure tightens its grip first. The rider follows the
  // movement, then the animal throws up its muzzle before the release.
  const [period, breath] = beast.userData.voiceCue
  for (const [key, anchor, second] of [
    ['pullCord', guide.grip, 4.38],
    ['pullBreath', guide.mouth, 4.7],
    ['poleBreath', horseman.mouth, 6.12],
    ['tailSnort', beast.userData.mouth, breath],
    ['poleSlip', horseman.lowerGrip, 17.78],
  ])
    w.animate.push(accents(w, key, anchor, period, [second], [0, 0, 0]))
  return { bank, pier, wheel, beast, horseman, guide }
}
