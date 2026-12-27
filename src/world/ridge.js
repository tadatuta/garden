import { thicket } from './thicket.js'
import { Model } from './art.js'
import { animal } from './animal.js'
import { X, Z } from './map.js'
import { terrainY } from './grove.js'
import { pivot, pulse } from './rig.js'
import { ridgeSites } from './pasture.js'

// The nearest two animals are seen almost in full. Higher up only
// backs and ears clear the slope. Their hidden legs use the hoof rig.
export function ridge(w) {
  thicket(w)
  for (const [i, site] of ridgeSites.entries()) {
    const [u, v, size, yaw, kind, dye, name] = site
    const m = new Model(w, u, v, name)
    m.additional = true
    m.antlerless = kind === 'stag'
    const period = 15.8 + 1.47 * i,
      at = 3.41 + i * 2.02
    animal(m, kind, dye, (_model, b) => {
      b.voice = [kind === 'horse' ? 'whinny' : 'huff', 8.2, 0.084, period, 1.04 + i * 0.084, 'brush']
      b.voiceCue = [period, at]
      b.voicePoint = [b.reach + 0.41, b.eye - 0.25, 0.026]
    })
    const o = m.place(size, yaw, 0.79, terrainY(w.ground, X(u), Z(v)))
    const a = o.actor
    a.fixed = kind !== 'cat'
    const move = a.update
    a.update = (a, t, eye) => {
      move(a, t, eye)
      // The flank is higher than the turf. Share this clearance
      // through the neck, including the two ears and eyelids.
      if (kind === 'cat')
        for (let j = 2; j <= 9; j++) a.b[j].elements[13] += 0.081 * Math.min(1, (j - 1) / 3)
      const lift = pulse(t % period, at - 0.41, at, at + 0.29, at + 1.1)
      if (lift)
        pivot(a.b[5], a.b[4], [a.beast.reach + 0.087, a.beast.eye - 0.172, 0], 0, 0, -0.115 * lift)
    }
  }
}
