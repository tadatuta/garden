import { dragonTree } from './dragonTree.js'
import { woodland } from './woodland.js'
import { strands } from './distant.js'
import { inlet } from './pond/inlet.js'
import { ridge } from './ridge.js'
import { litter } from './litter.js'
import { scenes } from './scenes/index.js'
import { slopes } from './slopes.js'
import { perform } from './rig.js'
import { meadow } from './grove.js'
import { shore } from './shore.js'
import { optics } from './optics.js'
import { distanceDetail, mobileLevels } from './distance.js'
import { fruits } from './fruits.js'
import { garden } from './garden.js'
import { hell } from './hell.js'
import { carousel } from './carousel.js'
import { groundAnimals } from './footing.js'
import { cove } from './rookery/index.js'
import { transplant } from './art.js'
import { city } from './city.js'
import { eden } from './eden.js'
import * as T from 'three'
import { detail } from '../forms.js'
import { beginScene } from './identity.js'
import { land } from './land.js'
import { towers } from './towers.js'
import { light } from './paint.js'
import { height, bounds } from './map.js'
// Desktop can supply the decoded indices here. Phones need them before
// the first mobile.collect(), and synchronous tools pass them up front.
export const BEFORE_LEVELS = 13

// The browser yields between workshops, keeping the map and loading
// painting responsive. Node tools exhaust exactly the same sequence.
export function triptych(...args) {
  const stages = assemble(...args)
  let state
  do state = stages.next()
  while (!state.done)
  return state.value
}
export function* assemble(
  renderer,
  cpu,
  panels,
  cache,
  mode = 'near',
  { handheld = false, recovery = false, baked } = {}
) {
  detail(cpu)
  const blocks = [],
    scene = new T.Scene()
  const w = {
    scene,
    cpu,
    handheld,
    recovery,
    baked: handheld ? undefined : baked,
    blocks,
    herd: [],
    animate: [],
    after: [],
    height,
    bounds,
    block: (x, z, r) => blocks.push([x, z, r]),
  }
  const mobile = mobileLevels(w, cache)
  yield 1
  beginScene(w, 'light')
  light(w, panels)
  yield 2
  beginScene(w, 'land')
  land(w)
  w.baked = undefined
  mobile?.collect()
  yield 3
  beginScene(w, 'towers')
  towers(w)
  yield 4
  beginScene(w, 'woodland')
  dragonTree(w)
  woodland(w)
  yield 5
  beginScene(w, 'eden')
  eden(w)
  mobile?.collect()
  yield 6
  beginScene(w, 'city')
  city(w)
  mobile?.collect()
  yield 7
  hell(w)
  mobile?.collect()
  yield 8
  beginScene(w, 'carousel')
  carousel(w)
  mobile?.collect()
  yield 9
  beginScene(w, 'fruits')
  fruits(w)
  yield 10
  beginScene(w, 'garden')
  garden(w)
  yield 11
  beginScene(w, 'rookery')
  transplant(w, cove, 573, 656, 1.33, 0, -32)
  w.scene.updateMatrixWorld()
  for (const [key, build] of Object.entries(scenes)) {
    beginScene(w, 'scenes/' + key)
    build(w)
  }
  mobile?.collect()
  beginScene(w, 'litter')
  litter(w)
  beginScene(w, 'ridge')
  ridge(w)
  beginScene(w, 'inlet')
  inlet(w)
  beginScene(w, 'strands')
  strands(w)
  w.scene.updateMatrixWorld()
  yield 12
  groundAnimals(w)
  const downloaded = yield BEFORE_LEVELS
  cache ??= downloaded
  distanceDetail(w, cache, mobile)
  if (handheld) {
    // The phone buffers own their remapped indices. Release the decoded
    // source lists before allocating the shadow atlas and GPU buffers.
    cache?.clear()
  }
  yield 14
  beginScene(w, 'slopes')
  slopes(w)
  beginScene(w, 'shore')
  shore(w)
  yield 15
  for (const group of w.herd) group.visible = false
  w.bake(renderer)
  for (const group of w.herd) group.visible = true
  yield 16
  beginScene(w, 'meadow')
  meadow(w)
  w.perform = (t, eye) => {
    w.scene.updateMatrixWorld()
    perform(w, t, eye)
  }
  yield 17
  optics(w)
  for (const f of w.after) f()
  return w
}
