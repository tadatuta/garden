import { clamp, color } from '../paint.js'
import { grazingDoe } from './ridgeDoe.js'
import { hunterCoat, feed } from './ridgeHunter.js'
import { thicket } from './thicket.js'
import { Model } from './art.js'
import { animal } from './animal.js'
import { X, Z } from './map.js'
import { terrainY } from './grove.js'
import { blink, pivot, pulse } from './rig.js'
import { ridgeSites } from './pasture.js'

// The deer in front of the horns is plain brown with a pale underside.
// By the forest the corresponding flank and breast are a cooler grey.
function ridgeCoat(m, dye) {
  const { position: p, color: c } = m.shapes[0].attributes
  const light = color(m.u === 307 ? 0xcfb375 : 0xbcbba5)
  const dark = color(dye)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const belly = clamp((1.21 - y) * 3.24) * clamp((0.73 - Math.abs(x)) * 3.97)
    const breast = clamp((x - 0.61) * 2.29) * clamp((y - 1.06) * 2.41)
    const nap = Math.sin(53 * y + 16 * x + 3 * Math.cos(19 * z))
    const pigment = dark
      .clone()
      .lerp(light, 0.66 * belly + 0.29 * breast)
      .multiplyScalar((0.73 + 0.11 * nap) * (0.62 + 0.38 * clamp(y)))
    c.setXYZ(i, pigment.r, pigment.g, pigment.b)
  }
}

// The nearest two animals are seen almost in full. Higher up only
// backs and ears clear the slope. Their hidden legs use the hoof rig.
export function ridge(w) {
  thicket(w)
  for (const [i, site] of ridgeSites.entries()) {
    const [u, v, size, yaw, kind, dye, name] = site
    if (kind === 'doe') {
      grazingDoe(w, site)
      continue
    }
    const m = new Model(w, u, v, name)
    m.additional = true
    m.antlerless = kind === 'stag'
    const period = 15.8 + 1.47 * i,
      at = 3.41 + i * 2.02
    animal(m, kind, dye, (_model, b) => {
      if (kind === 'cat') hunterCoat(m)
      else if (u > 280) ridgeCoat(m, dye)
      b.voice = [kind === 'horse' ? 'whinny' : 'huff', 8.2, 0.084, period, 1.04 + i * 0.084, 'brush']
      b.voiceCue = [period, at]
      b.voicePoint = [b.reach + 0.41, b.eye - 0.25, 0.026]
    })
    const o = m.place(size, yaw, 0.79, terrainY(w.ground, X(u), Z(v)))
    const a = o.actor
    a.fixed = true
    const move = a.update
    a.update = (a, t, eye) => {
      move(a, t, eye)
      if (kind === 'cat') return feed(a, t, eye, t % period, at)
      const lift = pulse(t % period, at - 0.41, at, at + 0.29, at + 1.1)
      if (kind === 'horse' || u === 307 || u === 390) {
        const grey = kind === 'horse'
        const turn = grey ? 1.78 - 0.35 * lift + 0.047 * Math.sin(t * 1.76) : 0.053 * Math.sin(t * 1.33)
        const nod = 0.036 * Math.sin(t * 1.79) + 0.064 * lift
        const { b, beast } = a
        pivot(b[2], b[1], [0.528, 1.383, 0], 0, 0.231 * turn, 0.091 + nod)
        pivot(b[3], b[2], [0.89, 1.76, 0], 0, 0.324 * turn, 0.042 + nod)
        pivot(
          b[4],
          b[3],
          [beast.reach - 0.126, beast.eye - 0.049, 0],
          0,
          0.445 * turn,
          grey ? -0.29 : 0.32
        )
        pivot(b[5], b[4], [beast.reach + 0.087, beast.eye - 0.172, 0])
        const shut = blink(t, a.id + 33)
        for (const d of [-1, 1]) {
          pivot(
            b[d < 0 ? 6 : 7],
            b[4],
            [beast.reach - 0.091, beast.eye + 0.115, 0.135 * d],
            0,
            d * (grey ? 0.17 : -0.77),
            0.088 * Math.sin(t * 2.8 + d)
          )
          b[d < 0 ? 8 : 9]
            .makeScale(1, 1 - 0.94 * shut, 1)
            .setPosition(0, (beast.eye + 0.008) * 0.94 * shut, -d * 0.012 * shut)
            .premultiply(b[4])
        }
      }
      if (lift)
        pivot(a.b[5], a.b[4], [a.beast.reach + 0.087, a.beast.eye - 0.172, 0], 0, 0, -0.115 * lift)
    }
  }
}
