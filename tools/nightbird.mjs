import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { voices, locate } from '../src/acoustics.js'
import { owl } from '../src/world/garden.js'
import { footbird } from '../src/world/footbird.js'
import { randomSeed } from '../src/paint.js'
import { arrange } from '../src/world/arrangement.js'
import { terrainY } from '../src/world/grove.js'
import { height } from '../src/world/map.js'
import { perform } from '../src/world/rig.js'
import { conversations } from '../src/world/acting.js'
import { nightOwl } from '../src/world/nightOwl.js'
import branch from '../src/world/scenes/nightbird.js'
import { surface, partition } from './mesh-contact.mjs'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, scene: new T.Scene(), paints: [], animate: [], cast: [] }
  const face = nightOwl(w)
  branch(w)
  w.scene.updateMatrixWorld(true)
  const perch = w.scene.getObjectByName('Развилка под лапами совы')
  const fork = surface(perch)
  fork.skin()
  const q = new T.Vector3()
  const feet = w.scene.getObjectByName('Лапы совы')
  const a = feet.geometry.attributes.position
  // Curl geometries are written in rib order; recover the hook tips from their last ring.
  const samples = []
  let k = 0
  for (let foot = 0; foot < 2; foot++) {
    k += ((cpu ? 8 : 15) + 1) * ((cpu ? 5 : 10) + 1)
    for (let digit = 0; digit < 4; digit++) {
      k += ((cpu ? 6 : 11) + 1) * ((cpu ? 4 : 8) + 1)
      const n = cpu ? 4 : 8,
        step = cpu ? 5 : 10
      const point = new T.Vector3()
      for (let i = 0; i < n; i++)
        point.add(new T.Vector3().fromBufferAttribute(a, k + step * (n + 1) + i))
      samples.push(point.divideScalar(n))
      k += (step + 1) * (n + 1)
    }
  }
  assert.equal(k, a.count)

  assert.deepEqual(feet.matrixWorld.elements, perch.matrixWorld.elements)
  for (const tip of samples) {
    tip.applyMatrix4(feet.matrixWorld)
    let gap = Infinity
    for (const { tri } of fork.tris) gap = Math.min(gap, tri.closestPointToPoint(tip, q).distanceTo(tip))
    assert(gap < 0.005, 'toe gap: ' + gap)
  }
  const sound = voices(w).find((s) => s.object === face)
  assert.deepEqual(sound.cue, [13.12, 4.32])
  const torso = w.scene.getObjectByName('Сова над садом')
  const lids = face.children.map((o) => o.children[0].geometry.attributes.position)
  let difference = 0,
    breathMin = Infinity,
    breathMax = 0,
    rotation = 0
  const closed = [false, false]
  for (let i = 0; i <= 2624; i++) {
    const t = i * 0.01
    for (const update of w.animate) update(t)
    w.scene.updateMatrixWorld(true)
    assert(feet.matrixWorld.equals(perch.matrixWorld))
    const mouth = face.localToWorld(new T.Vector3(0.5, 4.6, 22.4))
    assert(locate(sound, q).distanceTo(mouth) < 1e-6)
    const mid = (lids[0].count / (cpu ? 5 : 8) - 1) / 2
    difference = Math.max(difference, Math.abs(lids[0].getY(mid) - lids[1].getY(mid)))
    for (const [j, eye] of face.children.entries()) {
      assert.equal(eye.scale.y, 1)
      if (lids[j].getY(mid) < 0) closed[j] = true
    }
    rotation = Math.max(rotation, Math.abs(face.rotation.y))
    breathMin = Math.min(breathMin, torso.scale.z)
    breathMax = Math.max(breathMax, torso.scale.z)
  }
  assert(closed.every(Boolean) && difference > 1)
  assert(rotation > 0.18 && breathMax - breathMin > 0.0018)
  for (const t of [0, 1.78, 1.93, 9.1]) {
    for (const update of w.animate) update(t)
    for (const eye of face.children)
      for (const lid of eye.children) {
        const g = lid.geometry,
          { position, normal } = g.attributes
        const a = new T.Vector3(),
          b = new T.Vector3(),
          c = new T.Vector3(),
          n = new T.Vector3()
        for (let i = 0; i < g.index.count; i += 3) {
          a.fromBufferAttribute(position, g.index.getX(i))
          b.fromBufferAttribute(position, g.index.getX(i + 1)).sub(a)
          c.fromBufferAttribute(position, g.index.getX(i + 2)).sub(a)
          n.fromBufferAttribute(normal, g.index.getX(i))
          assert.ok(b.cross(c).dot(n) > 0, 'Eyelid triangle faces inwards')
        }
      }
  }

  console.log(
    cpu ? 'lite' : 'full',
    'eight claws on the fork, independent lids, two cycles, voice at beak'
  )
}

for (const cpu of [true, false]) {
  detail(cpu)
  // Keep the original IDs. They seed individual head and arm movements.
  const w = {
    cpu,
    height,
    scene: new T.Scene(),
    animate: [],
    after: [],
    cast: Array(459).fill(null),
    paints: [],
    r: randomSeed(7934),
    blocks: [],
    block(...a) {
      this.blocks.push(a)
    },
  }
  w.ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
  const terrain = w.ground.attributes.position
  for (let i = 0; i < terrain.count; i++) terrain.setY(i, height(terrain.getX(i), terrain.getZ(i)))
  owl(w)
  w.cast.length = 612
  const bird = footbird(w, w.owlGrip)
  w.cast = w.cast.filter(Boolean)
  assert.deepEqual(
    w.cast.map((a) => a.id),
    [460, 461, 462, 463, 613]
  )
  branch(w)
  arrange(w)
  w.scene.updateMatrixWorld()
  conversations(w)
  const sounds = voices(w).filter((s) => s.actor === bird.actor)
  assert.equal(sounds.length, 1)
  assert.deepEqual(sounds[0].cue, [9, 3.21])
  const cup = w.scene.getObjectByName('Розовый плод под совой')
  const eye = cup.position.clone().add(new T.Vector3(1, 2, 5))
  const items = w.cast.map((a) => a.o)
  w.scene.traverse((o) => {
    if (
      !o.actor &&
      /Ветви и плоды совы|Вишня у совы|Слива у виска|Развилка под лапами совы|Розовый плод под совой|Лапы совы|Синие трилистники/.test(
        o.name
      )
    )
      items.push(o)
  })
  assert.equal(items.length, 14)
  const meshes = items.map((o) => surface(o, o.actor?.b))
  const tests = meshes.map(partition)
  const pt = new T.Vector3(),
    q = new T.Vector3()
  const sample = (pos, bone) =>
    pt.fromArray(pos).applyMatrix4(bird.actor.b[bone]).applyMatrix4(bird.matrixWorld)
  for (let k = 0; k <= 54; k++) {
    const t = (26.24 * k) / 54
    for (const update of w.animate) update(t, eye)
    w.scene.updateMatrixWorld()
    perform(w, t, eye)
    w.scene.updateMatrixWorld()
    for (const d of [-1, 1])
      assert(
        sample([0, 0, d * 0.034], d < 0 ? 11 : 12).distanceTo(w.owlGrip.perch(q, -d)) < 1e-6,
        'Lifted foot lost its bird'
      )
    assert(locate(sounds[0], q).distanceTo(sample([0.359, 0.343, 0], 3)) < 1e-6)
    for (const [i, m] of meshes.entries()) {
      m.skin()
      if (i < 4) {
        let gap = Infinity
        for (const v of m.points) gap = Math.min(gap, v.y - terrainY(w.ground, v.x, v.z))
        assert(gap >= -1e-5 && gap < 0.006, items[i].name + ' ground ' + gap)
      }
      for (let j = 0; j < Math.min(i, 5); j++) {
        const h = tests[i](meshes[j])
        if (h) assert.fail(h.a + ' crossed ' + h.b + ' at ' + t + ' ' + h.point.toArray())
      }
    }
    // A small downward translation should cross the hair. The earlier
    // placement hovered a hand's breadth over the head in the reverse view.
    const plum = w.cast[1].plum
    const index = items.indexOf(plum)
    plum.position.y -= 0.009
    plum.updateMatrixWorld()
    meshes[index].skin()
    assert(
      tests[index](meshes[1]),
      'Fruit separated from the temple at ' + t + ' ' + plum.position.toArray()
    )
    plum.position.y += 0.009
    plum.updateMatrixWorld()
    for (const j of [0, 2]) {
      const stem = meshes[items.indexOf(w.cast[j].gift)]
      const tip = stem.points.at(-1)
      let gap = Infinity
      for (const { tri } of meshes[j].tris)
        gap = Math.min(gap, tri.closestPointToPoint(tip, q).distanceTo(tip))
      assert(gap < 0.009, 'Stalk at hand ' + j + ' gap ' + gap)
    }
  }
  console.log(
    cpu ? 'lite' : 'full',
    'four bodies, two grips, two feet on the instep and all branches over 26.24s'
  )
}
