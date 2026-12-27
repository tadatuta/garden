import { bill } from './bill.js'
import { helm } from './helm.js'
import { tables } from './tables.js'
import { stoat } from './stoat.js'
import { Vector3 } from 'three'
import { accents } from '../chorus.js'
import { brace } from './brace.js'
import { crownDie } from './crownDie.js'
import { player } from './player.js'
import { wick } from './wick.js'

export function behind(w, table) {
  const root = brace(w, table)
  const bearer = wick(w, root)
  const { mouth, flame, crown, jug } = bearer.userData
  const die = crownDie(w, crown)
  const bent = player(w, root)
  bent.position.x = 0.306
  const beast = stoat(w, bent.userData.shoulders)
  const light = w.uniforms?.candle?.value
  if (light) {
    const p = new Vector3()
    // Run after the grip. Measure the glow in world coordinates even
    // when a newly assembled scene has not rendered a frame yet.
    const illuminate = (time) => {
      const t = ((time % 21) + 21) % 21
      flame.getWorldPosition(p)
      const swell = Math.sin((t * Math.PI) / 21) ** 2
      const flutter =
        swell *
        (0.105 * Math.sin(17.7 * t) + 0.063 * Math.sin(24.2 * t + 0.67) + 0.042 * Math.cos(39.1 * t))
      light.set(p.x, p.y + 0.074, p.z, 0.88 + flutter)
    }
    illuminate(0)
    w.animate.push(illuminate)
  }
  // Leave a gap between the dry impact at the catcher's hands and
  // the replies. The die in the woman's hair has no impact sound.
  const cue = (key, anchor, ...times) => w.animate.push(accents(w, key, anchor, 21, times, [0, 0, 0]))
  cue('wick', flame, 3.32, 14.66)
  cue('pitcher', jug, 1.163, 12.89)
  cue('lament', mouth, 5.859, 15.728)
  cue('stifle', bent.userData.mouth, 0.84, 12.548)
  cue('knuckle', bent.userData.fingertips[1], 15.742)
  cue('yelp', beast.userData.mouth, 1.04, 6.116)
  cue('hood', beast.userData.hood, 8.816, 16.142)
  const raised = tables(w, root)
  const watcher = helm(w, root)
  cue('steel', watcher.userData.steel, 6.16, 15.984)
  cue('visorBreath', watcher.userData.eye, 13.174)
  const bird = bill(w, root)
  cue('croakBill', bird.userData.bill, 1.006, 12.726)
  cue('snapBill', bird.userData.bill, 6.548, 16.371)
  return { root, bent, bearer, die, beast, raised, watcher, bird }
}
