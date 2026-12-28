import assert from 'node:assert/strict'
import * as T from 'three'
import { locate, voices } from '../src/acoustics.js'
import { Forms, detail } from '../src/forms.js'
import { color } from '../src/paint.js'
import { globe } from '../src/world/carving.js'
import { blink } from '../src/world/rig.js'
import { tawny } from '../src/world/tawny.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, animate: [], cast: [], scene: new T.Scene(), paints: [new T.MeshBasicMaterial()] }
  tawny(w)
  const bird = w.scene.getObjectByName('Неясыть у источника')
  const head = bird.getObjectByName('Голова неясыти')
  const wings = bird.children.filter((o) => o.userData.wing)
  const eyes = head.children.filter((o) => o.getObjectByName('Глаз неясыти'))
  assert.equal(w.animate.length, 3)
  assert.equal(wings.length, 2)
  assert.equal(eyes.length, 2)
  assert.deepEqual(bird.position.toArray(), [0, 3.61, -8.145])
  assert.deepEqual(bird.voiceAnchor.position.toArray(), [0, -0.082, 0.522])
  assert.equal(bird.voiceAnchor.parent, head)
  const owlVoices = voices(w).filter((voice) => voice.owner === bird)
  assert.equal(owlVoices.length, 1)
  const [owlVoice] = owlVoices
  assert.equal(owlVoice.object, bird.voiceAnchor)
  assert.deepEqual(
    [owlVoice.name, owlVoice.range, owlVoice.gain, owlVoice.rest, owlVoice.second],
    ['owl', 21, 0.32, 15, 'wings']
  )

  const ceramic = new Forms()
  globe(ceramic, true)
  const throat = new T.Mesh(ceramic.shapes[1], new T.MeshBasicMaterial({ side: T.DoubleSide }))
  throat.position.z = -10
  w.scene.add(throat)
  w.scene.updateMatrixWorld(true)
  const axis = new T.Vector3(1, 0, 0),
    shellCentre = new T.Vector3(0, 3.79, -10),
    shellPoint = new T.Vector3()
  const axial = (p) => p.sub(shellCentre).applyAxisAngle(axis, 0.046)
  const shell = throat.geometry.attributes.position,
    section = []
  for (let i = 0; i < shell.count; i += 64) {
    axial(shellPoint.fromBufferAttribute(shell, i).applyMatrix4(throat.matrixWorld))
    section.push([shellPoint.z, Math.hypot(shellPoint.x, shellPoint.y)])
  }
  const moving = []
  for (const part of [...wings, head])
    part.traverse((o) => {
      if (o.isMesh) moving.push(o)
    })
  let clearance = Infinity
  function clearanceAtPose() {
    for (const mesh of moving) {
      const points = mesh.geometry.attributes.position
      for (let i = 0; i < points.count; i++) {
        axial(shellPoint.fromBufferAttribute(points, i).applyMatrix4(mesh.matrixWorld))
        const next = section.findIndex(([z], j) => j > 0 && shellPoint.z >= z)
        assert(next > 0, 'moving vertex stays ahead of the back of the cavity')
        const [z, r] = section[next - 1],
          [nextZ, nextR] = section[next]
        const radius = T.MathUtils.lerp(nextR, r, (shellPoint.z - nextZ) / (z - nextZ))
        clearance = Math.min(
          clearance,
          radius * Math.cos(Math.PI / 64) - Math.hypot(shellPoint.x, shellPoint.y)
        )
      }
    }
  }
  const down = new T.Vector3(0, -1, 0),
    ray = new T.Raycaster(),
    tip = new T.Vector3()
  const torso = bird.children.find((o) => o.isMesh && !o.userData.wing)
  const { position: p, color: ink } = torso.geometry.attributes
  const claw = color(0x302d29)
  let contacts = 0
  for (const side of [-1, 1]) {
    for (const [spread, toeZ] of [
      [-0.069, 0.317],
      [0.006, 0.338],
      [0.072, 0.236],
      [-0.028, -0.06],
    ]) {
      let lowest = Infinity
      const x = side * (0.201 + 1.22 * spread)
      for (let i = 0; i < p.count; i++) {
        if (Math.abs(ink.getX(i) - claw.r) > 1e-6) continue
        if (Math.abs(p.getX(i) - x) > 0.006 || Math.abs(p.getZ(i) - toeZ + 0.023) > 0.008) continue
        if (p.getY(i) >= lowest) continue
        lowest = p.getY(i)
        tip.fromBufferAttribute(p, i)
      }
      assert(Number.isFinite(lowest))
      bird.localToWorld(tip)
      ray.set(tip.clone().addScaledVector(down, -0.21), down)
      const [hit] = ray.intersectObject(throat)
      assert(hit && Math.abs(hit.distance - 0.21) < 0.004, 'claw tip meets inner ceramic bevel')
      contacts++
    }
  }

  const visitor = new T.Vector3(-0.2, 4.08, -4.7)
  function pose(t) {
    for (const update of w.animate) update(t, visitor)
    w.scene.updateMatrixWorld(true)
  }
  const eye = eyes[0].getObjectByName('Глаз неясыти')
  const lid = eyes[0].getObjectByName('Верхнее веко')
  const forward = new T.Vector3(0, 0, 1),
    expectedAnchor = new T.Vector3()
  let blinks = 0,
    open = 0
  pose(0)
  const rest = head.rotation.y
  pose(4.59)
  assert.equal(head.rotation.y, rest)
  assert(Math.abs(eye.rotation.y) > 0.05, 'eyes lead the head')
  pose(5.3)
  assert(Math.abs(head.rotation.y - rest) > 0.14)
  for (let n = 0; n <= 1500; n++) {
    const t = n / 100
    pose(t)
    if (n % 5 === 0) clearanceAtPose()
    const closure = blink(t, 92)
    if (closure < 0.001 || closure > 0.999) {
      const socket = eyes[0]
      ray.set(
        socket.localToWorld(new T.Vector3(0, 0, 0.27)),
        forward.clone().transformDirection(socket.matrixWorld).negate()
      )
      const [first] = ray.intersectObjects([lid, eye])
      if (closure > 0.999) {
        assert.equal(first?.object, lid)
        blinks++
      } else {
        assert.equal(first?.object, eye)
        open++
      }
    }
    locate(owlVoice, tip)
    assert(tip.distanceTo(bird.voiceAnchor.getWorldPosition(expectedAnchor)) < 1e-9)
  }
  assert(blinks && open)
  assert(clearance > 0.005, 'head and wings clear the inside of the cavity')
  pose(5.3)
  const saved = eye.matrixWorld.toArray()
  pose(8.5)
  pose(5.3)
  assert.deepEqual(eye.matrixWorld.toArray(), saved)
  console.log(
    cpu ? 'lite' : 'full',
    contacts,
    'claw contacts,',
    (1000 * clearance).toFixed(1),
    'mm cavity clearance,',
    blinks,
    'closed frames, gaze, voice and pause'
  )
}
