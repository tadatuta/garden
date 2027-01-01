// node tools/music-contacts.mjs — rigging checks for the two foreground groups.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { unpack } from '../src/genesis/soma.js'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import { hell } from '../src/world/hell.js'
import { ensemble, ready } from '../src/inferno/cast.js'
import { music } from '../src/inferno/music.js'
import { impulses } from '../src/inferno/events.js'

await ready
const data = unpack(readFileSync('public/genesis/soma.bin').buffer)
const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
const identity = new T.Matrix4()
const hits = []
function surface(mesh, geo = mesh.geometry) {
  const shape = new T.BufferGeometry()
  const pos = geo.attributes.position.clone()
  const f = mesh.morphTargetInfluences?.[0]
  if (f) {
    const b = geo.morphAttributes.position[0].array
    for (let k = 0; k < pos.array.length; k++) pos.array[k] += (b[k] - pos.array[k]) * f
  }
  shape.setAttribute('position', pos.applyMatrix4(mesh.matrixWorld))
  shape.setIndex(geo.index)
  shape.computeBoundingBox()
  let tree
  return { box: shape.boundingBox, tree: () => (tree ??= new MeshBVH(shape, { indirect: true })) }
}

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    ground,
    animate: [],
    after: [],
    block() {},
    paints: Array(3).fill(new T.MeshBasicMaterial({ vertexColors: true })),
  }
  hell(w)
  const props = []
  w.scene.traverse((o) => {
    if (o.isMesh) props.push(o)
  })
  const root = new T.Group()
  w.scene.add(root)
  const cast = ensemble(w, root, data)
  music(cast)
  const { actors } = cast
  assert.equal(actors.length, 64)
  const bodies = actors.map((a) => (cpu ? a.low : a.high()))
  const surfaces = new Map()
  const meshOf = (o) => {
    if (!surfaces.has(o)) surfaces.set(o, surface(o))
    return surfaces.get(o)
  }
  const testReach = (who, joint, target, limit) => {
    const actor = actors.find((a) => a.spec.name === who)
    const start = actor.g.userData.joint(joint)
    const end = actor.g.localToWorld(
      actor.actor.table[joint].point.clone().sub(actor.origin).multiplyScalar(actor.unit)
    )
    const point = start.lerp(end, actor.body.morphTargetInfluences[0])
    const d = meshOf(w.scene.getObjectByName(target)).tree().closestPointToPoint(point).distance
    if (d > limit) hits.push([who, joint, target, d])
  }
  for (const t of [0, 0.86, 1.72, 3.55, 5.51]) {
    impulses(w, t)
    for (const animate of w.animate) animate(t)
    cast.update(t, new T.Vector3(46, 6, 28))
    w.scene.updateMatrixWorld(true)
    surfaces.clear()
    const mesh = props.map(meshOf)
    const occupied = []
    for (const [i, a] of actors.entries()) {
      const body = surface(a.body, bodies[i])
      for (const [k, other] of occupied.entries()) {
        if (!body.box.intersectsBox(other.box)) continue
        if (
          body
            .tree()
            .bvhcast(other.tree(), identity, { intersectsTriangles: (a, b) => a.intersectsTriangle(b) })
        )
          hits.push([a.spec.name, actors[k].spec.name, t, cpu])
      }
      occupied.push(body)
      for (const [k, prop] of mesh.entries()) {
        if (!body.box.intersectsBox(prop.box)) continue
        if (
          body
            .tree()
            .bvhcast(prop.tree(), identity, { intersectsTriangles: (a, b) => a.intersectsTriangle(b) })
        )
          hits.push([a.spec.name, props[k].name, t, cpu])
      }
    }
    for (const side of ['Left', 'Right']) {
      for (const who of ['Узник арфы', 'Привязанный к грифу'])
        testReach(who, side + 'Hand', 'Узлы на струнах и натянутые ремни', 0.112)
      testReach('Поднявший доску', side + 'HandMiddle2', 'Тавлеи, клинки и свеча', 0.112)
      testReach('Добыча на шесте', side + 'Foot', 'Шест, горн и сумка охотника', 0.112)
    }
    testReach('Внутри барабана', 'LeftHand', 'У синего барабана', 0.061)
    testReach('Треугольник у клавиш', 'RightHand', 'Палочка треугольника', 0.062)
    testReach('Заяц с рогом', 'RightHand', 'Шест, горн и сумка охотника', 0.124)
    testReach('Слепец на лире', 'LeftHandMiddle2', 'Стержень, чаша и подвес лиры', 0.124)
    testReach('Свеча и белый кувшин', 'LeftHandMiddle2', 'Опрокинутый стол', 0.165)
    testReach('Свеча и белый кувшин', 'RightHandMiddle2', 'Тавлеи, клинки и свеча', 0.17)
  }
  console.log(cpu ? 'lite' : 'full', actors.length, 'actors × 5 phases')
}
assert.deepEqual(hits, [])
