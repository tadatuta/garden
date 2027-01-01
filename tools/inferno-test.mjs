import { MeshBVH } from 'three-mesh-bvh'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { unpack } from '../src/genesis/soma.js'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import { hell } from '../src/world/hell.js'
import { populate } from '../src/inferno/index.js'
const data = unpack(readFileSync('public/genesis/soma.bin').buffer)
const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    ground,
    height,
    animate: [],
    after: [],
    block() {},
    paints: Array(3).fill(new T.MeshBasicMaterial({ vertexColors: true })),
    uniforms: { time: { value: 0 } },
  }
  hell(w)
  const { actors, views, update } = await populate(w, data)
  console.log(cpu ? 'lite' : 'full', actors.length, 'actors', Object.keys(views).length, 'views')
  assert.equal(actors.length, 214)
  assert.equal(Object.keys(views).length, 21)
  assert.ok(actors.some((a) => a.spec.name === 'Человек-дерево'))
  assert.ok(actors.some((a) => a.spec.name === 'Птицеголовый князь'))
  for (const { actor, spec, body, g } of actors) {
    assert.equal(Object.keys(actor.table).length, 110)
    for (const side of ['Left', 'Right']) {
      const j = actor.table
      for (const [from, to] of [
        ['Leg', 'Shin'],
        ['Shin', 'Foot'],
        ['Arm', 'ForeArm'],
        ['ForeArm', 'Hand'],
      ]) {
        const a = j[side + from],
          b = j[side + to]
        assert.ok(
          Math.abs(a.rest.distanceTo(b.rest) - a.point.distanceTo(b.point)) < 0.001,
          spec.name + ' ' + side + to
        )
      }
      const arm = spec['arm' + side[0]]
      if (arm?.target && spec.name.startsWith('На блюде')) {
        assert.ok(
          g.userData.joint(side + 'Hand').distanceTo(new T.Vector3(...arm.target)) < 0.002,
          spec.name
        )
      }
    }
    for (const a of [
      body.geometry.attributes.position,
      body.geometry.morphAttributes.position[0],
      body.geometry.attributes.color,
    ])
      assert.ok(a.array.every(Number.isFinite), spec.name)
    assert.ok(g.userData.joint('Head').toArray().every(Number.isFinite), spec.name)
  }
  // Verify the actual high-resolution skin relative to its support
  // at both ends of the animation, before camera-dependent decimation.
  const captive = actors.find((a) => a.spec.name === 'Перегнувшийся через ключ')
  const tree = actors.find((a) => a.spec.portrait === 'tree')
  for (const a of [captive, tree]) {
    const mesh = new T.Mesh(a.high())
    mesh.applyMatrix4(a.body.matrix)
    a.g.add(mesh)
    w.scene.updateMatrixWorld()
    const p = new T.Vector3()
    for (const phase of [0, 1]) {
      mesh.morphTargetInfluences[0] = phase
      let clearance = Infinity
      const inverse = a.g.parent.matrixWorld.clone().invert()
      for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
        mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld)
        if (a === tree) clearance = Math.min(clearance, 11.133 - p.y)
        else {
          p.applyMatrix4(inverse)
          clearance = Math.min(clearance, Math.hypot(Math.hypot(p.x, p.y) - 0.414, p.z) - 0.065)
        }
      }
      assert.ok(
        clearance >= -0.001 && clearance < (a === tree ? 0.15 : 0.003),
        a.spec.name + ' clearance ' + clearance
      )
    }
    mesh.removeFromParent()
    mesh.geometry.dispose()
  }
  const spears = actors.filter((a) => a.g.getObjectByName('Копьё'))
  assert.equal(spears.length, 17)
  for (const { g, spec } of spears) {
    const grip = g.userData.joint('RightHandMiddle2').lerp(g.userData.joint('RightHandMiddleEnd'), 0.5)
    const staff = g.getObjectByName('Копьё')
    assert.ok(staff.getWorldPosition(new T.Vector3()).distanceTo(grip) < 0.0001, spec.name)
  }
  for (const { actor, spec } of actors.filter((a) => a.spec.jaw)) {
    const { Head, Jaw } = actor.table
    const angle = T.MathUtils.radToDeg(Head.delta.angleTo(Jaw.delta))
    assert.ok(Math.abs(angle - spec.jaw[1]) < 0.001, spec.name + ' jaw ' + angle)
  }
  const singer = actors.find((a) => a.spec.portrait === 'chorus')
  const camera = new T.PerspectiveCamera(64, 1, 0.025, 400)
  const centre = singer.g.getWorldPosition(new T.Vector3())
  camera.position.copy(centre).add(new T.Vector3(0, 0, singer.spec.size * 8))
  camera.lookAt(centre)
  update(0, camera.position, camera)
  assert.equal(singer.body.geometry, singer.low)
  camera.fov = 12
  camera.updateProjectionMatrix()
  update(0, camera.position, camera, true)
  assert.ok(singer.face.visible && singer.body.geometry !== singer.low)
  for (const [i, { x, y, z }] of Object.values(views).entries()) {
    const eye = new T.Vector3(x, y, z)
    assert.ok(eye.toArray().every(Number.isFinite))
    for (const f of w.animate) f(i * 1.21, eye)
    assert.ok(actors.some((a) => a.body.geometry !== a.low))
    w.scene.updateMatrixWorld()
    w.scene.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite), o.name))
  }

  // Both graphics profiles use the same body proxies, so split the
  // contact phases across them. Include the two opposite falls.
  for (const t of cpu ? [0, 8.1, 12.2] : [3.55, 22.5, 27]) {
    for (const f of w.animate) f(t, new T.Vector3(55, 12, 1))
    w.scene.updateMatrixWorld()
    contacts(actors, t)
  }
}

// Sample the animated mesh in world coordinates. Build separate BVHs so
// reordering triangles for the test cannot alter a shared LOD index.
function contacts(actors, t) {
  const meshes = actors.map(({ spec, body, low }) => {
    const geo = new T.BufferGeometry()
    const p = low.attributes.position.clone()
    const end = low.morphAttributes.position[0].array
    const f = body.morphTargetInfluences[0]
    for (let k = 0; k < p.array.length; k++) p.array[k] += (end[k] - p.array[k]) * f
    p.applyMatrix4(body.matrixWorld)
    geo.setAttribute('position', p)
    geo.setIndex(low.index)
    geo.computeBoundingBox()
    return { geo, name: spec.name, box: geo.boundingBox }
  })
  const identity = new T.Matrix4()
  for (const [i, a] of meshes.entries())
    for (let j = i + 1; j < meshes.length; j++) {
      const b = meshes[j]
      if (!a.box.intersectsBox(b.box)) continue
      a.bvh ??= new MeshBVH(a.geo, { indirect: true })
      b.bvh ??= new MeshBVH(b.geo, { indirect: true })
      const hit = a.bvh.bvhcast(b.bvh, identity, {
        intersectsTriangles: (u, v) => u.intersectsTriangle(v),
      })
      assert.ok(!hit, a.name + ' × ' + b.name + ' at ' + t)
    }
}
