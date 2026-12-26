import { sedge } from './sedge.js'
import { Model } from '../art.js'
import { birdRig } from '../fauna.js'
import { ivoryWatch } from '../pond/ivoryWatch.js'
import { ivoryReach } from '../pond/ivoryReach.js'
import { ivoryRest } from '../pond/ivoryRest.js'
import { spoonbill } from '../pond/spoonbill.js'
import { fry } from './fry.js'
import { duck } from './duck.js'
import bronze from './bronze.js'
import pearl from './pearl.js'
import bud from './bud.js'
import stripe from './stripe.js'
import mud from './mud.js'
import loach from './loach.js'
import black from './black.js'
import umber from './umber.js'
import clay from './clay.js'
import bill from './bill.js'
import teal from './teal.js'
import ochre from './ochre.js'
import shade from './shade.js'
import low from './low.js'
import gold from './gold.js'
import sickle from './sickle.js'
import blackcap from './blackcap.js'
import collar from './collar.js'

// The white waders form two pairs. The little ochre creatures break the
// water between them. The two islands of dark ducks continue downstream.
export function marsh(w) {
  for (const [portrait, name, u, v, s, yaw] of [
    [ivoryWatch, 'Цапля со светлым клювом', 22.1, 451.6, 0.98, -0.06],
    [ivoryReach, 'Цапля с вытянутой шеей', 64, 456, 1, 3.16],
    [ivoryRest, 'Цапля в полудрёме', 51.5, 464.3, 0.94, 3.07],
    [spoonbill, 'Колпица на отмели', 38.6, 468.3, 1, 3.12],
  ]) {
    const m = new Model(w, u, v, name)
    birdRig(m, 'heron')
    const { update, ...voice } = portrait(m)
    const { actor } = m.place(s, yaw)
    const move = actor.update
    Object.assign(actor.beast, voice, { portrait: u, wader: true, chestSize: 0.76 })
    actor.update = (a, t, eye) => {
      move(a, t, eye)
      update(a, t, eye)
    }
  }
  for (const item of [
    [bronze, 38.4, 449.9, 1.49, 3.18],
    [pearl, 29.5, 452.4, 1.38, 0.19],
    [bud, 16.95, 450.8, 0.62, 3.29],
    [stripe, 17.9, 453.9, 0.81, 0.15],
    [mud, 18.7, 457.9, 1.16, 3.09],
    [loach, 17.8, 462.1, 0.74, -0.04],
  ])
    fry(w, ...item)
  for (const item of [
    [black, 69.3, 486.1, 1.12, 0.05],
    [umber, 96, 513.7, 1.12, 0.04, 0.99],
    [clay, 125, 508.3, 1.08, 3.13],
    [bill, 90, 487.9, 0.95, 3.07],
    [teal, 101.5, 483.1, 1, 3.16],
    [ochre, 120, 486.7, 1.04, 3.05, 0.94],
    [shade, 106.6, 492.9, 0.98, 0.21, 0.21],
    [low, 121.6, 497.4, 1.06, -0.06, 0.32],
    [gold, 79.7, 469.3, 0.94, 3.1, 0.7],
    [sickle, 84.8, 476.5, 1.16, 0.11, 0.52],
    [blackcap, 112.3, 475.8, 1.08, 3.09],
    [collar, 130.4, 471.5, 1.04, -0.1, 0.08, true],
  ])
    duck(w, ...item)
  sedge(w, w.cast.slice(-12))
}
