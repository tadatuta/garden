import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { detail } from '../src/forms.js'
import { unpack } from '../src/genesis/soma.js'
import { ensemble, ready } from '../src/inferno/cast.js'
import { throne } from '../src/inferno/throne.js'
import { distanceDetail } from '../src/world/distance.js'

await ready
const data = unpack(readFileSync('public/genesis/soma.bin').buffer)
const trees = new WeakMap()
const point = new T.Vector3()

// Refit only the changing skin, retaining the original vertex and index
// order for every other actor that shares SOMA's topology.
function surface(mesh) {
  const source = mesh.geometry
  const skin = source.morphAttributes.position
  if (!trees.has(source)) {
    const geometry = skin ? source.clone() : source
    trees.set(source, new MeshBVH(geometry, { indirect: true }))
  }
  const tree = trees.get(source)
  if (skin) {
    const pos = tree.geometry.attributes.position
    for (let j = 0; j < pos.count; j++) {
      mesh.getVertexPosition(j, point)
      pos.setXYZ(j, point.x, point.y, point.z)
    }
    tree.refit()
  }
  return { tree, world: mesh.matrixWorld }
}

function check(a, b, name, limit = 0) {
  const matrix = a.world.clone().invert().multiply(b.world)
  const hit = a.tree.bvhcast(b.tree, matrix, {
    intersectsTriangles: (u, v) => u.intersectsTriangle(v),
  })
  assert.ok(!hit, 'intersection ' + name)
  if (!limit) return
  // Separation alone could still leave the captive suspended in air.
  // Stop at the first vertex in range of the other surface.
  const pos = b.tree.geometry.attributes.position
  const max = limit / a.world.getMaxScaleOnAxis()
  for (let i = 0; i < pos.count; i++) {
    point.fromBufferAttribute(pos, i).applyMatrix4(matrix)
    if (a.tree.closestPointToPoint(point, {}, max, max)) return
  }
  assert.fail('lost contact ' + name)
}

for (const cpu of [true, false]) {
  detail(cpu)
  const root = new T.Group()
  const w = { scene: root, cpu, animate: [], block() {} }
  const cast = ensemble(w, root, data)
  throne(cast)
  distanceDetail(w)
  const prince = cast.actors.find((a) => a.spec.name === 'Птицеголовый князь')
  const captive = cast.actors.find((a) => a.spec.name === 'Узник в клюве')
  const falling = cast.actors.filter((a) => a.spec.name.startsWith('Падающий '))
  const pitchers = root.getObjectsByProperty('name', 'Зелёный кувшин')
  assert.equal(falling.length, 2)
  assert.equal(pitchers.length, 2)
  const { x, y, z } = cast.views.bill
  for (const [range, times] of [
    [0, [0, 1.4, 4, 6.3, 8.4, 10, 12, 15.4, 26]],
    [31, [1, 9]],
    [60, [4, 12]],
  ]) {
    const eye = new T.Vector3(x, y, z + range)
    for (const time of times) {
      for (const fn of w.animate) fn(time, eye)
      cast.update(time, eye, null, true)
      w.detailAt(eye, time)
      root.updateMatrixWorld(true)
      const king = surface(prince.body)
      const victim = surface(captive.body)
      const beak = surface(root.getObjectByName('Князь · совиный глаз и чёрный котёл'))
      const id = [cpu ? 'lite' : 'full', range, time].join('/')
      check(beak, victim, id + ' bill', 0.04)
      check(king, victim, id + ' hand', 0.046)
      check(king, beak, id + ' neck')
      check(king, surface(root.getObjectByName('Плетёная перевязь')), id + ' braid')
      const chair = surface(root.getObjectByName('Золотой стульчак и льняная подкладка'))
      check(king, chair, id + ' chair and linen', 0.055)
      for (const a of falling) check(chair, surface(a.body), id + ' ' + a.spec.name)
      for (const jug of pitchers) {
        check(king, surface(jug), id + ' pitcher and foot')
        check(chair, surface(jug), id + ' pitcher and rim')
      }
      check(victim, surface(root.getObjectByName('Дужка котла')), id + ' bail')
      captive.g.traverse((o) => {
        if (o.isMesh && o !== captive.body) check(beak, surface(o), id + ' hair and face')
      })
    }
  }
  console.log(cpu ? 'lite' : 'full', 'prince and captive, 3 distances, 13 poses')
}
