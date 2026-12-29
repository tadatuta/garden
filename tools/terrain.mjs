import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { banks } from '../src/cove/banks.js'
import { transplant } from '../src/world/art.js'
import { terrainY } from '../src/world/grove.js'
import { land } from '../src/world/land.js'
import { X, Z, closeUps } from '../src/world/map.js'
import { currentAt } from '../src/world/relief.js'
import { slopes } from '../src/world/slopes.js'

const cpu = !process.argv.includes('--full')
detail(cpu)
const w = {
  scene: new T.Scene(),
  r: randomSeed(7934),
  cpu,
  paint: new T.MeshBasicMaterial({ side: T.DoubleSide }),
  captureLandscape: new Map(),
  block(x, z, radius) {
    this.blocks.push([x, z, radius])
  },
  blocks: [],
  after: [],
}
land(w)
// The two hedges use different planting streams on the two detail levels.
// Check the arrival against trunks and the conversation against the canopy.
const silver = closeUps.crystal.silver
for (const [x, z, r] of w.blocks)
  assert(Math.hypot(x - silver.x, z - silver.z) > r + 0.34, 'Tree at the silver procession entrance')
for (const tree of w.captureLandscape.get('trees')) {
  const p = tree.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const dx = p.getX(i) - X(1335)
    if (Math.abs(dx) > 1.12) continue
    assert(Math.hypot(dx, p.getZ(i) - Z(264)) > 1.12, 'Branches among the three on the east bank')
  }
}
slopes(w)
const cove = transplant(
  w,
  (local) => {
    local.rookery = new T.Group()
    local.scene.add(local.rookery)
    banks(local)
  },
  573,
  656,
  1.33,
  0,
  -32
)
w.scene.updateMatrixWorld()
const ground = w.ground
// Test the actual triangles at intervals smaller than a grid cell.
// The arms must meet at the blue fountain without drowning the meadow
// between them. The bird basin must keep its western passage open.
function waterway(...line) {
  for (let k = 1; k < line.length; k++) {
    const [u, v] = line[k - 1],
      [a, b] = line[k]
    const steps = Math.ceil(Math.hypot(X(a) - X(u), Z(b) - Z(v)) / 0.18)
    for (let i = 0; i <= steps; i++) {
      const x = X(u + ((a - u) * i) / steps),
        z = Z(v + ((b - v) * i) / steps)
      assert(terrainY(ground, x, z) < -0.04, 'Dry channel at ' + [x, z])
    }
  }
}
// Keep a strip of water in front of the gold balcony all the way
// across the entrance, even on the coarse walking mesh.
waterway([888, 348], [907, 351], [926, 348])
// A row that starts too early grows through the waders in the oval
// window. Check leaves as well as trunks, including the near shore.
const orchard = w.scene.getObjectByName('Цветущие деревья по берегам рек').geometry.attributes.position
for (let i = 0; i < orchard.count; i++) {
  const x = orchard.getX(i),
    z = orchard.getZ(i)
  assert(Math.hypot(x - X(1059), z - Z(185)) > 6.1, 'Tree in front of the moon palace')
  assert(Math.hypot(x - X(1206), z - Z(313)) > 5.1, 'Tree in the spined sphere')
  assert(Math.hypot(x - X(757), z - Z(187)) > 5.15, 'Tree inside the blue rock')
}
waterway(
  [786, 125],
  [787, 136],
  [801, 151],
  [801, 210],
  [806, 220],
  [826, 240],
  [826, 257],
  [859, 281],
  [907, 313]
)
waterway(
  [1074, 136],
  [1071, 147],
  [1046, 160],
  [1046, 206],
  [1031, 221],
  [1008, 238],
  [1004, 255],
  [975, 286],
  [907, 313]
)
// Follow the separate back passages past the piers of the rose palace
// and the solid foot of the spined sphere, all the way under the ledge.
waterway(
  [441, 340],
  [446, 325],
  [465, 316],
  [497, 321],
  [533, 317],
  [559, 297],
  [594, 286],
  [624, 288],
  [656, 305],
  [687, 321]
)
waterway(
  [1105, 311],
  [1133, 301],
  [1155, 277],
  [1187, 264],
  [1220, 262],
  [1259, 274],
  [1276, 298],
  [1303, 312],
  [1373, 305],
  [1390, 311],
  [1393, 323]
)
waterway([820, 259], [900, 269], [1000, 258])
waterway(
  [474, 318],
  [530, 323],
  [664, 316],
  [744, 322],
  [907, 313],
  [1116, 322],
  [1229, 319],
  [1332, 311]
)
waterway([573, 656], [499, 670], [511, 716], [493, 737], [510, 760], [563, 773])
waterway([1399, 509], [1421, 522], [1466, 503], [1551, 524], [1693, 510], [1778, 496])
for (const [u, v] of [
  [905, 234],
  [563, 725],
  [913, 387],
  [913, 507],
  [1580, 420],
])
  assert(terrainY(ground, X(u), Z(v)) > 0.09, 'Submerged bank at ' + [u, v])
// Downstream is south under the two vaults, then outwards behind
// the side palaces. Sample independently of the control points.
for (const [u, v, dx, dz] of [
  [786, 133, 0, 1],
  [1074, 144, 0, 1],
  [801, 189, 0, 1],
  [1046, 188, 0, 1],
  [862, 282, -1, 0],
  [955, 283, 1, 0],
  [594, 286, -1, 0],
  [1187, 264, 1, 0],
  [444, 330, 0, 1],
  [1393, 320, 0, 1],
]) {
  const [x, z] = currentAt(u, v)
  assert(x * dx + z * dz > 0.13 && Math.hypot(x, z) <= 1.001, 'Current at ' + [u, v])
}
assert.deepEqual(currentAt(913, 449), [0, 0])
console.log('Four river arms, bird passage, ice and dry banks OK')
const p = new T.Vector3()
const matrix = new T.Matrix4()
const gap = () => p.y - terrainY(ground, p.x, p.z)
const shrubs = w.scene.getObjectByName('Растительность склонов')
let rooted = 0
for (const patch of shrubs.children) {
  const pos = patch.geometry.attributes.position
  let foot = 0
  for (let i = 1; i < pos.count; i++) if (pos.getY(i) < pos.getY(foot)) foot = i
  for (let i = 0; i < patch.count; i++) {
    patch.getMatrixAt(i, matrix)
    p.fromBufferAttribute(pos, foot).applyMatrix4(matrix)
    assert(gap() < 0, patch.name + ' ' + p.toArray())
    rooted++
  }
}
assert(rooted > 1000)
function blades(o) {
  const g = o.geometry,
    idx = g.index.array
  // The five rows of three vertices in blade() begin at the buried root.
  let count = 0
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i]
    if (
      idx[i + 1] !== a + 3 ||
      idx[i + 2] !== a + 1 ||
      idx[i + 3] !== a + 3 ||
      idx[i + 4] !== a + 4 ||
      idx[i + 5] !== a + 1 ||
      idx[i + 46] !== a + 14
    )
      continue
    p.fromBufferAttribute(g.attributes.position, a + 1).applyMatrix4(o.matrixWorld)
    assert(gap() < 0, 'Detached blade at ' + p.toArray())
    count++
    i += 45
  }
  return count
}
const rushes = blades(cove.rookery.getObjectByName('Камыши, венчики и чаши с семенами'))
const grass = w.scene.children.filter((o) => o.isMesh).reduce((sum, o) => sum + blades(o), 0)
assert(rushes > 2000 && grass > 4500)
console.log({ rushes, grass, rooted })
// All three rings share edge vertices across the back of the panorama.
// Only the inner and outer skirts may have edges with a single incident face.
const ridges = w.scene.children.filter((o) => o.name === 'Дальний кряж')
assert.equal(ridges.length, 3)
function openEdges(g) {
  const paired = new Map(),
    idx = g.index.array
  const edges = []
  for (let j = 0; j < idx.length; j += 3) {
    for (let i = 0; i < 3; i++) {
      const a = idx[j + i],
        b = idx[j + ((i + 1) % 3)]
      const key = Math.min(a, b) * g.attributes.position.count + Math.max(a, b)
      const n = paired.get(key) ?? 0
      assert(n < 2)
      paired.set(key, n + 1)
    }
  }
  for (const [key, n] of paired) if (n === 1) edges.push(Math.floor(key / g.attributes.position.count))
  return edges
}
for (const [i, range] of ridges.entries()) {
  const geo = range.geometry
  const skirt = openEdges(geo)
  const row = skirt.length / 2
  assert(row > 200)
  assert(skirt.every((k) => k < row || k >= geo.attributes.position.count - row))
  if (!i)
    for (let j = 0; j < row; j++) {
      p.fromBufferAttribute(geo.attributes.position, j)
      assert(Math.abs(p.x) < 96 && p.z >= -86 && p.z <= 118)
      assert(gap() <= -2.99)
    }
}
const mountains = w.scene.children[w.scene.children.indexOf(ridges.at(-1)) + 1]
assert.equal(openEdges(mountains.geometry).length, 0)
console.log('Closed peaks and ridgelines, all inner skirts below the terrain')
