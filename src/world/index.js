import { slopes } from './slopes.js'
import { routes, travel } from './walk.js'
import { conversations } from './acting.js'
import { perform } from './rig.js'
import { meadow } from './grove.js'
import { shore } from './shore.js'
import { optics } from './optics.js'
import { distanceDetail } from './distance.js'
import { garden } from './garden.js'
import { fruits } from './fruits.js'
import { carousel } from './carousel.js'
import { hell } from './hell.js'
import { city } from './city.js'
import { eden } from './eden.js'
import { creation } from './creation.js'
import * as T from 'three'
import { detail } from '../forms.js'
import { randomSeed } from '../paint.js'
import { land } from './land.js'
import { towers } from './towers.js'
import { light } from './paint.js'
import { height, bounds, X, Z } from './map.js'
import { cove } from '../cove/index.js'
import { transplant } from './art.js'
export function triptych(renderer, cpu, panels, cache, mode = 'near') {
  detail(cpu)
  const blocks = [],
    scene = new T.Scene()
  const w = {
    scene,
    cpu,
    blocks,
    mounts: [],
    animate: [],
    after: [],
    r: randomSeed(7934),
    height,
    bounds,
    block: (x, z, r) => blocks.push([x, z, r]),
  }
  light(w, panels)
  land(w)
  towers(w)
  creation(w)
  eden(w)
  city(w)
  hell(w)
  carousel(w)
  fruits(w)
  garden(w)
  const local = transplant(w, cove, 573, 656, 1.33, 0, -32)
  w.cove = local.rookery
  w.scene.updateMatrixWorld()
  conversations(w)
  routes(w, mode)
  distanceDetail(w, cache)
  slopes(w)
  shore(w)
  for (const group of w.mounts) group.visible = false
  for (const a of w.walkers) a.o.visible = false
  w.bake(renderer)
  for (const a of w.walkers) a.o.visible = true
  for (const group of w.mounts) group.visible = true
  meadow(w)
  w.perform = (t, eye) => {
    travel(w, t, eye)
    w.scene.updateMatrixWorld()
    perform(w, t, eye)
  }
  optics(w)
  for (const f of w.after) f()
  return w
}
