import { wellsprings, outlets } from '../../src/world/wellsprings.js'
import { azureBud } from '../../src/world/azureBud.js'
import { thornPalace } from '../../src/world/thornPalace.js'
import { moonPalace } from '../../src/world/moonPalace.js'
// Build actual game models without constructing unrelated continents or global navigation.
import * as T from 'three'
import { terrain } from './terrain.mjs'
import { detail } from '../../src/forms.js'
import { beginScene, resumeCast } from '../../src/world/identity.js'
import { height, bounds, views } from '../../src/world/map.js'
import { light } from '../../src/world/paint.js'
import { scenes } from '../../src/world/scenes/index.js'
import { arrange } from '../../src/world/arrangement.js'
import { solidField } from '../../src/world/solids.js'
import { conversations } from '../../src/world/acting.js'
import { perform } from '../../src/world/rig.js'
import { bathers, swim, wakes } from '../../src/world/swimming.js'
import { creation } from '../../src/world/creation.js'
import { eden, spires } from '../../src/world/eden.js'
import { strands } from '../../src/world/distant.js'
import { ranges } from '../../src/world/ranges.js'
import { ridge } from '../../src/world/ridge.js'
import { inlet } from '../../src/world/pond/inlet.js'
import { vault } from '../../src/world/towers.js'
import { transplant } from '../../src/world/art.js'
import { spring, treeMan } from '../../src/wings.js'
import { riverFountain } from '../../src/towers.js'
import { cove } from '../../src/cove/index.js'
import { orb, knot } from '../../src/cove/shallows.js'
import { cherryPool, crackedEgg, bubble, mussel } from '../../src/world/fruits.js'
import { footbird } from '../../src/world/footbird.js'
import { pods, garden, cave, citrine, owl } from '../../src/world/garden.js'
import { westernShow } from './west-audience.mjs'
import { carousel, litter } from '../../src/world/carousel.js'
import { city } from '../../src/world/city.js'
import { gaming, king, music, captives, tavern, tavernPortraits } from '../../src/world/hell.js'
import { harp } from '../../src/world/instruments.js'
import { reedCourt } from '../../src/world/reedCourt.js'
import { leafChoir } from '../../src/world/leafChoir.js'

function shore(w, build) {
  resumeCast(w, w.cpu ? 615 : 617, 28)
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
  horizon: [ranges, spires],
  rivers: [riverFountain, azureBud, thornPalace, moonPalace, wellsprings, outlets],
  crystal: [vault],
  fruit: [cherryPool, (w) => knot({ ...w, rookery: w.banks.fruit })],
  dew: [cherryPool, bubble, (w) => orb({ ...w, rookery: w.banks.glass })],
  rookery: [cherryPool, (w) => shore(w, cove)],
  egg: [crackedEgg],
  mussel: [mussel],
  cave: [cave],
  nightbird: [
    owl,
    (w) => {
      // In the full garden the bird on the instep enters after the orchard.
      resumeCast(w, w.cpu ? 612 : 614, 28)
      footbird(w, w.owlGrip)
    },
  ],
  amber: [citrine],
  // Orchard and tent consume the draws that set the yaw and size of
  // every foreground group. Keep these neighbours for the contact pass.
  blue: [garden],
  strawberry: [pods],
  circle: [carousel, westernShow],
  spiral: [litter],
  throne: [king],
  dice: [gaming],
  music: [harp, music],
  fire: [city],
  treeman: [(w) => transplant(w, treeMan, 1551, 524, 0.95, 0, -9), tavern],
}
const finish = {
  animals: [ridge],
  horizon: [strands],
  source: [inlet],
  music: [captives, reedCourt, leafChoir],
  treeman: [tavernPortraits],
}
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
    horizon: 'eden',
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
  // Original starting positions before each legacy ensemble. New named
  // actors have independent seeds and consume neither of these counters.
  const shift = cpu ? 0 : 2
  const starts = {
    animals: [1, 0],
    fire: [53, 0],
    treeman: [89, 4],
    music: [113, 4],
    throne: [145, 4],
    dice: [169, 4],
    circle: [cpu ? 190 : 194, 18],
    spiral: [388 + shift, 28],
    fruit: [422 + shift, 28],
    dew: [422 + shift, 28],
    rookery: [422 + shift, 28],
    egg: [429 + shift, 28],
    mussel: [435 + shift, 28],
    amber: [449 + shift, 28],
    nightbird: [459 + shift, 28],
    strawberry: [482 + shift, 28],
    cave: [501 + shift, 28],
    blue: [437 + shift, 28],
  }
  if (starts[key]) resumeCast(w, ...starts[key])
  for (const build of workshops[key]) build(w)
  w.scene.updateMatrixWorld()
  beginScene(w, 'scenes/' + key)
  resumeCast(w, 651 + shift, 28)
  scenes[key](w)
  for (const build of finish[key] ?? []) {
    const extra = { tavernPortraits: 29, captives: 32, reedCourt: 34, leafChoir: 37, ridge: 41 }[
      build.name
    ]
    if (extra) resumeCast(w, 652 + shift, extra)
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
