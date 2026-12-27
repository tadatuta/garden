import assert from 'node:assert/strict'
import * as T from 'three'
import { voices, locate } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { fruits } from '../src/world/fruits.js'
import dew from '../src/world/scenes/dew.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    cast: [],
    paints: [],
    animate: [],
    after: [],
    r: randomSeed(7934),
    block() {},
    film: new T.MeshBasicMaterial({ side: T.DoubleSide }),
  }
  fruits(w)
  const start = w.animate.length
  dew(w)
  const mesh = (name) => w.scene.getObjectByName(name)
  const head = mesh('Мышь принюхивается'),
    tube = mesh('Прозрачное горлышко плода')
  const feet = mesh('Лапы мыши на стекле')
  w.scene.updateMatrixWorld()
  const source = voices(w).find((s) => s.object === head)
  assert.ok(source.event && source.detail && source.name === 'brush')
  const [period, at] = source.cue
  const local = new T.Vector3(),
    nose = new T.Vector3(),
    rest = new T.Vector3()
  let nearest = Infinity,
    peak = 0
  for (let frame = 0; frame <= 600; frame++) {
    const t = (period * frame) / 300
    for (let i = start; i < w.animate.length; i++) w.animate[i](t)
    w.scene.updateMatrixWorld()
    locate(source, nose)
    tube.worldToLocal(local.copy(nose))
    const clearance = 0.793 - Math.hypot(local.y - 1.18, local.z)
    nearest = Math.min(nearest, clearance)
    assert.ok(local.x > 2.51 && local.x < 5.57 && clearance > 0.025)
    if (!frame) rest.copy(nose)
    if (frame % 300 === 0) assert.ok(rest.distanceTo(nose) < 1e-6)
    if (Math.abs((t % period) - at) < 0.025) peak = Math.max(peak, rest.distanceTo(nose))
  }
  assert.ok(peak > 0.01)
  const ray = new T.Raycaster()
  const pos = feet.geometry.attributes.position
  const contacts = new Set()
  for (let i = 0; i < pos.count; i++) {
    local.fromBufferAttribute(pos, i).applyMatrix4(feet.matrixWorld)
    ray.set(local.clone().add(new T.Vector3(0, 0.2, 0)), new T.Vector3(0, -1, 0))
    const gap = ray.intersectObject(tube, false)[0]?.distance - 0.2
    if (Math.abs(gap) < 0.002) {
      tube.worldToLocal(local)
      contacts.add((local.x > 5.09 ? 2 : 0) + (local.z > 0.36 ? 1 : 0))
    }
  }
  assert.equal(contacts.size, 4)
  console.log({ cpu, nearest, peak, feet: contacts.size })
}
