import { strands } from './distant.js'
import { inlet } from './pond/inlet.js'
import { leafChoir } from './leafChoir.js'
import { reedCourt } from './reedCourt.js'
import { ridge } from './ridge.js'
import { litter } from './litter.js'
import { arrange } from './arrangement.js'
import { solidField } from './solids.js'
import { bathers, swim, wakes } from './swimming.js'
import { scenes } from './scenes/index.js'
import { slopes } from './slopes.js'
import { routes, travel } from './walk.js'
import { conversations } from './acting.js'
import { perform } from './rig.js'
import { meadow } from './grove.js'
import { shore } from './shore.js'
import { optics } from './optics.js'
import { distanceDetail, mobileLevels } from './distance.js'
import { garden } from './garden.js'
import { fruits } from './fruits.js'
import { carousel } from './carousel.js'
import { hell, tavernPortraits, captives } from './hell.js'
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
  { handheld = false, recovery = false } = {}
) {
  detail(cpu)
  const blocks = [],
    scene = new T.Scene()
  const w = {
    scene,
    cpu,
    handheld,
    recovery,
    blocks,
    mounts: [],
    animate: [],
    after: [],
    r: randomSeed(7934),
    height,
    bounds,
    block: (x, z, r) => blocks.push([x, z, r]),
  }
  const mobile = mobileLevels(w, cache)
  yield 1
  light(w, panels)
  yield 2
  land(w)
  mobile?.collect()
  yield 3
  towers(w)
  yield 4
  creation(w)
  yield 5
  eden(w)
  mobile?.collect()
  yield 6
  city(w)
  mobile?.collect()
  yield 7
  hell(w, mobile?.collect)
  mobile?.collect()
  yield 8
  carousel(w)
  mobile?.collect()
  yield 9
  fruits(w)
  yield 10
  garden(w)
  yield 11
  const local = transplant(w, cove, 573, 656, 1.33, 0, -32)
  w.cove = local.rookery
  w.scene.updateMatrixWorld()
  for (const build of Object.values(scenes)) build(w)
  mobile?.collect()
  litter(w)
  tavernPortraits(w)
  captives(w)
  reedCourt(w)
  leafChoir(w)
  ridge(w)
  inlet(w)
  strands(w)
  arrange(w)
  w.scene.updateMatrixWorld()
  yield 12
  solidField(w)
  conversations(w)
  bathers(w, mode)
  routes(w, mode)
  yield 13
  distanceDetail(w, cache, mobile)
  if (handheld) {
    // The phone buffers own their remapped indices. Release the decoded
    // source lists before allocating the shadow atlas and GPU buffers.
    cache?.clear()
    w.poses?.clear()
  }
  yield 14
  slopes(w)
  shore(w)
  for (const group of w.mounts) group.visible = false
  for (const a of w.walkers) a.o.visible = false
  yield 15
  for (const a of w.swimmers) a.o.visible = false
  w.bake(renderer)
  for (const a of w.swimmers) a.o.visible = true
  for (const a of w.walkers) a.o.visible = true
  for (const group of w.mounts) group.visible = true
  yield 16
  meadow(w)
  w.perform = (t, eye) => {
    swim(w, t, eye)
    travel(w, t, eye)
    w.scene.updateMatrixWorld()
    perform(w, t, eye)
    w.throwDie?.(t)
    wakes(w, t, eye)
  }
  yield 17
  optics(w)
  for (const f of w.after) f()
  return w
}
