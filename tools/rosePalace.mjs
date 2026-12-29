import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { bearing, locate, voices } from '../src/acoustics.js'
import { crossedCue } from '../src/world/events.js'
import { assertClear, failPose, partition, surface } from './lib/contacts.mjs'
import { createScene } from './lib/scene.js'

for (const cpu of [true, false]) {
  const w = createScene('crystal', { cpu })
  const { scene } = w
  const palace = scene.getObjectByName('Полый розовый дворец')
  const glass = scene.getObjectByName('Стеклянные трубы розового дворца')
  const acrobat = scene.getObjectByName('На колючей дуге')
  const thread = scene.getObjectByName('Красный плод на нити')
  const thorns = scene.getObjectByName('Шипы над галереей')
  const tree = scene.getObjectByName('Деревце в чаше розовой башни')
  assert(palace && glass && acrobat && thread && tree && thorns)
  assert.equal(scene.getObjectsByProperty('name', palace.name).length, 1)
  assert(glass.material.transparent && !glass.material.depthWrite)
  scene.updateMatrixWorld(true)

  function probe(from, to, object = palace) {
    const start = palace.localToWorld(new Vector3(...from))
    const end = palace.localToWorld(new Vector3(...to))
    const ray = new Raycaster(start, end.clone().sub(start).normalize(), 0, start.distanceTo(end))
    return ray.intersectObject(object, false)
  }
  // Clear headroom in both directions all the way through the gate.
  for (const x of [0.14, 0.58, 0.98])
    for (const y of [0.05, 0.72, 1.88, 2.53]) {
      assert.equal(probe([x, y, 6], [x, y, -5]).length, 0, 'gate from the terrace')
      assert.equal(probe([x, y, -5], [x, y, 6]).length, 0, 'gate from the river')
    }
  for (const z of [-0.52, -0.3, -0.08])
    assert.equal(probe([-6, 1.71, z], [6, 1.71, z]).length, 0, 'under the side arches')
  assert(probe([0.58, 4.14, 5], [0.58, 4.14, -5]).length >= 2, 'lintels flank the passage')
  // A visitor on the terrace has a floor and an open back aperture.
  assert.equal(probe([0.3, 9.65, 1.6], [0.3, 9.65, -3.1]).length, 0, 'open gallery')
  assert(probe([0.3, 9.75, 0.3], [0.3, 8.63, 0.3]).length > 0, 'gallery deck')
  assert(probe([4.86, 4.76, 2.6], [4.86, 4.76, 1.45], glass).length > 0, 'right end of the glass tube')
  for (const x of [-3, 3])
    for (const z of [-1.84, 1.84]) {
      const p = palace.localToWorld(new Vector3(x, 0, z))
      assert(w.blocks.some((block) => block[0] === p.x && block[1] === p.z && block[2] === 1.04))
      assert(probe([x * 0.12, 1.05, z], [x, 1.05, z]).length > 0, 'stone at the collider')
    }

  const sounds = voices(w)
  const rustle = sounds.find((s) => s.object === tree)
  const tension = sounds.find((s) => s.object === thread)
  assert(rustle && tension && sounds.indexOf(tension) > sounds.indexOf(rustle))
  assert.equal(tension.detailKey, 'crystal/thread')
  assert(tension.id < 0 && rustle.id > 0)
  const [period, at] = tension.cue
  assert.equal(crossedCue(at - 0.01, at, period, at), 0)
  assert.equal(crossedCue(at + period - 0.01, at + period, period, at), 1)
  assert.equal(crossedCue(at, at, period, at), null)
  assert.equal(crossedCue(at + 0.1, at, period, at), null)

  const eye = palace.localToWorld(new Vector3(-0.65, 20.64, 2.74))
  const listener = {
    position: eye,
    quaternion: palace.quaternion,
  }
  const source = new Vector3()
  const foot = new Vector3()
  const down = new Vector3(0, -1, 0)
  const arch = surface(palace)
  const briar = surface(thorns)
  const architecture = partition(arch)
  const spines = partition(briar)
  const figure = surface(acrobat, acrobat.actor.b, (a, b, c) => Math.max(a.y, b.y, c.y) > 0.21)
  partition(figure)
  arch.skin()
  briar.skin()
  // Only the heads move. Keep the pairs of hands on both shoulders
  // and the feet on the glass while checking every other pair for overlap.
  const placed = (mesh) => {
    const skin = surface(mesh)
    const hit = partition(skin)
    skin.skin()
    return { mesh, skin, hit }
  }
  const occupants = scene.children
    .filter((mesh) => mesh.children[0]?.name === mesh.name + ' · взгляд')
    .map((mesh) => ({ ...placed(mesh), head: placed(mesh.children[0]) }))
  assert.equal(occupants.length, 17)
  const tube = placed(glass)
  const base = occupants.find((o) => o.mesh.name === 'На колпачке')
  const inverted = occupants.find((o) => o.mesh.name === 'Стойка на плечах')
  for (const [i, o] of occupants.entries()) {
    if (o === inverted) assert(base.hit(o.skin), 'handstand on the seated figure')
    else if (o.mesh.name === 'Под плитой на стекле') assert(tube.hit(o.skin), 'standing on the glass')
    else if (o.mesh.name !== 'Подплывающий под арку')
      assert(architecture(o.skin), o.mesh.name + ' lost its support')
    for (const other of occupants.slice(0, i)) {
      if (o === inverted && other === base) continue
      assertClear(other.hit(o.skin), 0)
    }
  }
  const sampleTimes = [
    ...Array.from({ length: 73 }, (_, i) => (2 * period * i) / 72),
    at,
    at + period,
  ].sort((a, b) => a - b)
  let smallest = Infinity
  let largest = 0
  let travel = 0
  let first
  for (const t of sampleTimes) {
    w.pose(t, eye)
    scene.updateMatrixWorld(true)
    figure.skin()
    assertClear(architecture(figure), t)
    assertClear(spines(figure), t)
    for (const { head } of occupants) head.skin.skin()
    for (const o of occupants) {
      assertClear(architecture(o.head.skin), t)
      assertClear(spines(o.head.skin), t)
      for (const other of occupants) {
        if (other === o) continue
        assertClear(other.hit(o.head.skin), t)
        assertClear(other.head.hit(o.head.skin), t)
      }
    }
    for (const { ankle, thigh } of acrobat.actor.body.legs) {
      foot
        .fromArray(ankle)
        .applyMatrix4(acrobat.actor.b[thigh + 2])
        .applyMatrix4(acrobat.matrixWorld)
      const gap = new Raycaster(foot, down).intersectObject(palace, false)[0]?.distance
      if (!(gap >= 0.026 && gap <= 0.129))
        failPose('Ankle lost contact with the crest: ' + gap, t, [acrobat.name], foot)
      smallest = Math.min(smallest, gap)
      largest = Math.max(largest, gap)
    }
    locate(tension, source)
    assert(source.distanceTo(thread.localToWorld(new Vector3(...thread.userData.foley.point))) < 1e-9)
    first ??= source.clone()
    travel = Math.max(travel, first.distanceTo(source))
    if (t === period || t === 2 * period)
      assert(first.distanceTo(source) < 1e-9, 'thread at cycle stitch')
    if (t === at || t === at + period) {
      assert(Math.abs(thread.rotation.z - 0.092) < 1e-9, 'tension at the end of the swing')
      assert(bearing(listener, source, tension.range).gain > 0, 'source audible on the crest')
      assert(
        bearing({ ...listener, position: eye.clone().add(new Vector3(0, 0, 16)) }, source, tension.range)
          .gain === 0
      )
    }
  }
  assert(travel > 0.009, 'sound follows the thread')
  console.log(
    cpu ? 'lite' : 'full',
    palace.geometry.index.count / 3,
    'triangles,',
    (smallest * 1000).toFixed(1) + '–' + (largest * 1000).toFixed(1),
    'mm below ankles,',
    sampleTimes.length,
    'phases over two cycles, gate, gallery, glass and audio verified'
  )
}
