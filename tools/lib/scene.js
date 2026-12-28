// Build actual game models without constructing unrelated continents or global navigation.
import * as T from 'three'
import { terrain } from './terrain.mjs'
import { detail } from '../../src/forms.js'
import { beginScene } from '../../src/world/identity.js'
import { height, bounds, views } from '../../src/world/map.js'
import { light } from '../../src/world/paint.js'
import { scenes } from '../../src/world/scenes/index.js'
import { arrange } from '../../src/world/arrangement.js'
import { solidField } from '../../src/world/solids.js'
import { conversations } from '../../src/world/acting.js'
import { perform } from '../../src/world/rig.js'
import { bathers, swim, wakes } from '../../src/world/swimming.js'
import { creation } from '../../src/world/creation.js'
import { eden } from '../../src/world/eden.js'
import { ranges } from '../../src/world/ranges.js'
import { inlet } from '../../src/world/pond/inlet.js'
import { vault } from '../../src/world/towers.js'
import { transplant } from '../../src/world/art.js'
import { spring, treeMan } from '../../src/wings.js'
import { fountain } from '../../src/towers.js'
import { cove } from '../../src/cove/index.js'
import { orb, knot } from '../../src/cove/shallows.js'
import { cherryPool, crackedEgg, bubble, mussel } from '../../src/world/fruits.js'
import { pods, groups, cave, citrine, owl } from '../../src/world/garden.js'
import { carousel, litter } from '../../src/world/carousel.js'
import { prince } from '../../src/world/prince.js'
import { city } from '../../src/world/city.js'
import { gaming, music, captives, tavern, tavernPortraits } from '../../src/world/hell.js'
import { harp } from '../../src/world/instruments.js'
import { reedCourt } from '../../src/world/reedCourt.js'
import { leafChoir } from '../../src/world/leafChoir.js'

function shore(w, build) {
  beginScene(w, 'cove')
  const local = transplant(w, build, 573, 656, 1.33, 0, -32)
  w.cove = local.rookery
}
const workshops = {
  creation: [creation],
  source: [
    (w) =>
      transplant(w, (local) => spring(local, (...args) => w.pitSound?.(...args)), 216, 546, 1.07, 0, -10),
  ],
  animals: [eden],
  horizon: [ranges],
  rivers: [(w) => transplant(w, fountain, 907, 313, 1.06, 0, -9)],
  crystal: [vault],
  fruit: [cherryPool, (w) => knot({ ...w, rookery: w.banks.fruit })],
  dew: [cherryPool, bubble, (w) => orb({ ...w, rookery: w.banks.glass })],
  rookery: [cherryPool, (w) => shore(w, cove)],
  egg: [crackedEgg],
  mussel: [mussel],
  cave: [cave],
  nightbird: [owl],
  amber: [citrine],
  blue: [owl, pods, groups],
  strawberry: [pods],
  circle: [carousel],
  spiral: [litter],
  throne: [(w) => prince(w, 1718, 835)],
  dice: [gaming],
  music: [harp, music],
  fire: [city],
  treeman: [(w) => transplant(w, treeMan, 1551, 524, 0.95, 0, -9), tavern],
}
const finish = { source: [inlet], music: [captives, reedCourt, leafChoir], treeman: [tavernPortraits] }
export const keys = Object.keys(workshops)
export function createScene(key, { cpu = true, panels, mode = 'near' } = {}) {
  if (!keys.includes(key)) throw Error('Unknown scene ' + key)
  detail(cpu)
  const blocks = []
  const w = {
    scene: new T.Scene(),
    ground: terrain(),
    height,
    bounds,
    cpu,
    cast: [],
    blocks,
    mounts: [],
    after: [],
    animate: [],
    motion: mode,
    block: (x, z, r) => blocks.push([x, z, r]),
  }
  beginScene(w, 'light')
  light(w, panels)
  const scope = {
    source: 'towers',
    animals: 'eden',
    horizon: 'land',
    rivers: 'towers',
    crystal: 'towers',
    fruit: 'fruits',
    dew: 'fruits',
    rookery: 'fruits',
    egg: 'fruits',
    mussel: 'fruits',
    nightbird: 'garden',
    amber: 'garden',
    blue: 'garden',
    cave: 'garden',
    strawberry: 'garden',
    circle: 'carousel',
    spiral: 'carousel',
    fire: 'city',
  }
  beginScene(w, scope[key] ?? key)
  for (const build of workshops[key]) build(w)
  w.scene.updateMatrixWorld()
  beginScene(w, 'scenes/' + key)
  scenes[key](w)
  for (const build of finish[key] ?? []) {
    beginScene(w, build.name)
    build(w)
  }
  beginScene(w, 'arrange')
  arrange(w)
  w.scene.updateMatrixWorld()
  solidField(w)
  conversations(w)
  bathers(w, mode)
  for (const apply of w.after) apply()
  const view = views[key]
  const observer = new T.Vector3(view.x, height(view.x, view.z) + 1.61, view.z)
  w.pose = (t, eye = observer) => {
    w.uniforms.time.value = t
    for (const fn of w.animate) fn(t, eye)
    swim(w, t, eye)
    w.scene.updateMatrixWorld()
    perform(w, t, eye)
    w.throwDie?.(t)
    wakes(w, t, eye)
    w.scene.updateMatrixWorld()
  }
  return w
}
