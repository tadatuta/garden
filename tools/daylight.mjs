// Exercise the local light camera and water field without a WebGL context.
import assert from 'node:assert/strict'
import * as T from 'three'
import { localSun } from '../src/world/contact.js'
import { attach, skin, bind } from '../src/world/rig.js'
import { shore } from '../src/world/shore.js'
for (const cpu of [true, false]) {
  const geometry = bind(new T.BoxGeometry(0.35, 1.5, 0.35), 1)
  const w = {
    scene: new T.Scene(),
    cpu,
    uniforms: { time: { value: 0 }, sun: { value: new T.Vector3(-0.79, 0.87, 0.32).normalize() } },
  }
  const performer = new T.Mesh(geometry, skin(new T.ShaderMaterial()))
  const group = new T.Group()
  w.scene.add(group)
  group.add(performer)
  const actor = attach(w, performer, () => {})
  const solid = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial())
  w.scene.add(solid)
  const dispose = localSun(w)
  const eye = new T.Vector3(-12, 1.62, 17)
  let renders = 0
  const renderer = {
    setRenderTarget(target) {
      if (target) assert.equal(target.depthTexture, w.uniforms.nearShadow.value)
    },
    render(scene, camera) {
      renders++
      assert.equal(scene.children.length, 2)
      const [flex, wall] = scene.children
      assert.equal(flex.visible, group.visible)
      assert.equal(wall.visible, true)
      assert.equal(flex.matrixWorld, performer.matrixWorld)
      assert.equal(flex.geometry, performer.geometry)
      flex.onBeforeRender(this, scene, camera, geometry, flex.material)
      assert.equal(flex.material.uniforms.bones.value, actor.b)
      assert.ok(new T.Vector3().copy(eye).project(camera).length() < 0.6)
    },
  }
  const update = (t) => {
    w.uniforms.time.value = t
    w.scene.updateMatrixWorld()
    w.updateSun(renderer, eye)
  }
  update(0.05)
  const first = w.uniforms.localMatrix.value.clone()
  update(0.06)
  assert.equal(renders, 1)
  group.visible = false
  performer.geometry = geometry.clone()
  eye.x += 0.00001
  update(0.39)
  assert.equal(renders, 2)
  const next = w.uniforms.localMatrix.value
  for (const i of [12, 13]) assert.ok(Math.abs(first.elements[i] - next.elements[i]) < 1e-12)
  group.visible = true
  eye.z += 21
  update(0.4)
  assert.equal(renders, 3)
  assert.ok(!first.equals(w.uniforms.localMatrix.value))
  // A new walking pose, with a stationary camera and a 60 Hz frame.
  actor.last = 0.4167
  actor.b[1].makeTranslation(0.054, 0, 0)
  performer.position.copy(eye)
  update(actor.last)
  assert.equal(renders, 4)
  update(actor.last)
  assert.equal(renders, 4)
  dispose()
  performer.geometry.dispose()
  geometry.dispose()
}
const w = {
  ground: new T.PlaneGeometry(12, 12, 4, 4).rotateX(-Math.PI / 2),
  blocks: [],
  animate: [],
  dispose() {},
  uniforms: {
    bankCoord: { value: new T.Vector4() },
    bankTexture: {},
    wakes: {},
    footShadow: {},
    riderShadow: {},
  },
  cast: [
    { body: true, id: 2, o: { matrixWorld: new T.Matrix4().makeTranslation(0, -0.5, -16) } },
    { body: true, id: 3, o: { matrixWorld: new T.Matrix4().makeTranslation(10, 1, -16) } },
  ],
}
shore(w)
const { image } = w.uniforms.wakes.value
const at = (x, z) => {
  const k =
    (Math.floor(((z + 43) * image.width) / 80) * image.width +
      Math.floor(((x + 40) * image.width) / 80)) *
    4
  return [...image.data.slice(k, k + 3)]
}
assert.ok(at(0, -16)[2] > 249)
assert.notDeepEqual(at(0.47, -16), [128, 128, 0])
assert.deepEqual(at(2, -16), [128, 128, 0])
assert.deepEqual(at(10, -16), [128, 128, 0])
w.dispose()
console.log('Shadow alignment, transforms, joint updates, visibility, LOD changes and bather ripples OK')
