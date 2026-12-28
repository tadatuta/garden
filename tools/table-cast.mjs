import { terrain as makeTerrain } from './lib/terrain.mjs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { arrange } from '../src/world/arrangement.js'
import { gaming } from '../src/world/hell.js'
import { height } from '../src/world/map.js'
import { perform } from '../src/world/rig.js'
import { partition, surface } from './mesh-contact.mjs'

export function tableCast() {
  const cpu = !process.argv.includes('--full')
  detail(cpu)
  const ground = makeTerrain()
  const w = {
    cpu,
    ground,
    height,
    scene: new T.Scene(),
    cast: Array(169).fill({}),
    flesh: { defines: { ARTICULATED: 1 }, uniforms: { bones: {} } },
    r: randomSeed(2143019306),
    animate: [],
    paints: [],
    blocks: [],
    block(...ball) {
      this.blocks.push(ball)
    },
  }
  gaming(w)
  w.cast = w.cast.slice(169)
  arrange(w)
  w.scene.updateMatrixWorld()
  const root = w.scene.getObjectByName('Над левым краем стола')
  const frame = root.matrixWorld.clone().invert()
  function skin(o, include) {
    let bones
    if (o.geometry.attributes.joints) {
      o.onBeforeRender(null, null, null, null, w.flesh)
      bones = w.flesh.uniforms.bones.value
      assert(bones)
    }
    const s = surface(o, bones, include)
    s.skin()
    s.test = partition(s)
    return s
  }
  return { cpu, w, root, frame, skin }
}
