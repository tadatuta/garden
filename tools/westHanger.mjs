import assert from 'node:assert/strict'
import { Box3, Line3, Mesh, Scene, Vector3 } from 'three'
import { locate, voices } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { terrainY } from '../src/world/grove.js'
import { beginScene, resumeCast } from '../src/world/identity.js'
import { height } from '../src/world/map.js'
import { perform } from '../src/world/rig.js'
import { spottedShell, westDome, twig as twigControl } from '../src/world/westDome.js'
import { westHanger } from '../src/world/westHanger.js'
import { failPose, partition, surface } from './lib/contacts.mjs'
import { limbContacts } from './lib/limbs.js'
import { terrain } from './lib/terrain.mjs'
import { gap, shoulderContact } from './mesh-contact.mjs'

const point = new Vector3()
const midpoint = new Vector3()
const line = new Line3()
const arms = [13, 14, 15, 16, 17, 18, 25, 26]
const faceBones = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

function patch(mesh, bones, ceiling = Infinity) {
  const area = {
    tris: mesh.tris.filter(
      ({ bone, tri }) => bones.includes(bone) && tri.getMidpoint(midpoint).y < ceiling
    ),
    skin() {},
  }
  const hit = partition(area, true)
  return { area, hit }
}

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    height,
    ground: terrain(),
    scene: new Scene(),
    cast: [],
    paints: [],
    blocks: [],
    block(...args) {
      this.blocks.push(args)
    },
  }
  beginScene(w, 'garden')
  resumeCast(w, 521 + (cpu ? 0 : 2), 28)
  const shell = westDome(w)
  const o = westHanger(w, shell)
  const a = o.actor
  const face = a.body.face
  const period = face.breathPeriod
  const voice = voices(w).find((s) => s.actor === a)
  assert(a.carrier)
  assert.equal(a.collider, undefined)
  assert.equal(a.id, cpu ? 522 : 524)
  assert.deepEqual(a.study(0), { fix: 0 })
  assert.deepEqual(a.study(period), { fix: 0 })
  assert.equal(voice.bone, a.b[face.slot])
  assert.deepEqual(voice.cue, [period, face.breathAt - 0.29])

  w.scene.updateMatrixWorld()
  const figure = surface(o, a.b)
  partition(figure)
  figure.skin()
  const shellMesh = surface(shell)
  const shellHit = partition(shellMesh)
  shellMesh.skin()

  const model = spottedShell(w)
  const parts = model.shapes.map((geometry) => {
    const mesh = new Mesh(geometry)
    mesh.name = shell.name
    mesh.matrixWorld.copy(shell.matrixWorld)
    return mesh
  })
  const attachment = new Vector3(...twigControl[0])
  const twig = parts.find(
    (part) => part.geometry.parameters?.path?.getPoint(0).distanceToSquared(attachment) < 1e-12
  )
  assert(twig)
  twig.name += ' · ветка'
  const twigMesh = surface(twig)
  partition(twigMesh)
  twigMesh.skin()
  const { path, tubularSegments, radialSegments } = twig.geometry.parameters
  const branch = Array.from({ length: tubularSegments + 1 }, (_, i) => {
    const centre = path.getPointAt(i / tubularSegments).applyMatrix4(shell.matrixWorld)
    point
      .fromBufferAttribute(twig.geometry.attributes.position, i * (radialSegments + 1))
      .applyMatrix4(shell.matrixWorld)
    return { centre, radius: point.distanceTo(centre) }
  })
  const casing = surface(parts[0])
  partition(casing)
  casing.skin()
  const fruit = parts
    .filter((part) => {
      const bounds = new Box3().setFromBufferAttribute(part.geometry.attributes.position)
      return bounds.min.x > 0.72 && bounds.min.y > 1.75 && bounds.min.y < 2.48
    })
    .map((part) => {
      const mesh = surface(part)
      partition(mesh)
      mesh.skin()
      return mesh
    })
  assert(fruit.length > 1)

  const shoulder = shoulderContact(figure)
  const firstLeg = patch(figure, [19, 20, 21])
  const secondLeg = patch(figure, [22, 23, 24])
  const lowLeg = patch(figure, [20, 21, 23, 24])
  const torso = patch(figure, [1, 2])
  const skull = patch(figure, faceBones)
  const hands = patch(figure, arms)
  const knees = a.body.legs.map(({ knee, thigh }) => {
    point.fromArray(knee).applyMatrix4(a.b[thigh]).applyMatrix4(o.matrixWorld)
    const height = point.y - 0.085
    return [patch(figure, [thigh], height), patch(figure, [thigh + 1, thigh + 2], height)]
  })
  for (const region of [firstLeg, secondLeg, lowLeg, torso, skull, hands, ...knees.flat()])
    region.area.skin()

  const eye = shell.localToWorld(new Vector3(0.3, 1.73, 2.7))
  perform(w, 0.9, eye)
  assert.equal(a.noticedAt, 0.9)
  const steps = 360
  const phases = [0, 0.07, 2.03, 3.57, 5.09, 7.86, 8.95, 9.98, 10.07, 10.35, 10.49, 13.84, period]
  const distanceTimes = new Set([...phases, ...phases.map((phase) => period + phase)])
  const triangleTimes = new Set([
    ...distanceTimes,
    ...Array.from({ length: 81 }, (_, i) => (i * period * 2) / 80),
  ])
  const times = new Set([
    ...triangleTimes,
    ...Array.from({ length: steps + 1 }, (_, i) => (i * period * 2) / steps),
  ])
  const placedKnees = a.body.legs.map(({ knee, thigh }) => new Vector3(...knee).applyMatrix4(a.b[thigh]))
  let armGap = Infinity,
    faceGap = Infinity,
    voiceTravel = 0
  const support = [Infinity, Infinity]
  const initialSound = new Vector3()
  w.nextGlance = Infinity
  for (const t of [...times].sort((x, y) => x - y)) {
    a.noticedAt = t < period ? 8.82 : period + 8.82
    eye.x = shell.position.x + (t < period ? -0.54 : 1.91)
    perform(w, t, eye)
    const fail = (message, object, point) => failPose(message, t, [a.key, object], point)
    limbContacts([a], (_actor, other, part, depth, position) =>
      fail(`${part} overlap ${Math.round(depth * 1000)} mm`, other.key ?? shell.name, position)
    )
    for (const [index, ball] of a.outline.entries()) {
      // The last portion of each thigh and the start of each calf wrap
      // round their own support. Check those tight contacts on the skin.
      if ([2, 3, 4, 10, 11, 12].includes(index)) continue
      for (let i = 1; i < branch.length; i++) {
        line.set(branch[i - 1].centre, branch[i].centre)
        line.closestPointToPoint(ball.centre, true, point)
        const width = Math.max(branch[i - 1].radius, branch[i].radius)
        if (point.distanceTo(ball.centre) < width + ball.radius * a.size)
          fail('Limb capsule crossed branch', twig.name, point)
      }
    }
    locate(voice, point)
    if (t === 0) initialSound.copy(point)
    voiceTravel = Math.max(voiceTravel, initialSound.distanceTo(point))
    for (const [i, { thigh, knee }] of a.body.legs.entries()) {
      point.fromArray(knee).applyMatrix4(a.b[thigh])
      if (point.distanceToSquared(placedKnees[i]) > 1e-10)
        fail('Knee slipped on its branch', twig.name, point.applyMatrix4(o.matrixWorld))
    }
    if (!triangleTimes.has(t)) continue
    figure.skin()
    torso.area.skin()
    skull.area.skin()
    hands.area.skin()
    const collision =
      shellHit(figure) ??
      shoulder() ??
      firstLeg.hit(secondLeg.area) ??
      torso.hit(lowLeg.area) ??
      skull.hit(hands.area) ??
      knees.map(([thigh, shin]) => thigh.hit(shin.area)).find(Boolean)
    if (collision) failPose('Surfaces crossed', t, [collision.a, collision.b], collision.point)
    for (const p of figure.points) {
      if (p.y <= terrainY(w.ground, p.x, p.z)) fail('Hanger below ground', shell.name, p)
    }
    if (!distanceTimes.has(t)) continue
    for (const [i, { thigh, knee }] of a.body.legs.entries()) {
      const clearance = Math.min(gap(figure, thigh, twigMesh), gap(figure, thigh + 1, twigMesh))
      support[i] = Math.min(support[i], clearance)
      if (clearance > 0.013) {
        point.fromArray(knee).applyMatrix4(a.b[thigh]).applyMatrix4(o.matrixWorld)
        fail('Knee left its support', twig.name, point)
      }
    }
    faceGap = Math.min(faceGap, gap(figure, 3, casing))
    if (faceGap < 0.19)
      fail(
        'Head clearance to casing',
        shell.name,
        point.fromArray(face.origin).applyMatrix4(a.b[3]).applyMatrix4(o.matrixWorld)
      )
    for (const mesh of fruit)
      for (const { id, wrist } of a.body.arms) {
        armGap = Math.min(armGap, gap(figure, id + 1, mesh), gap(figure, id + 2, mesh))
        if (armGap < 0.075)
          fail(
            'Arm clearance to buds',
            shell.name,
            point
              .fromArray(wrist)
              .applyMatrix4(a.b[id + 2])
              .applyMatrix4(o.matrixWorld)
          )
      }
  }
  assert(voiceTravel > 0.007)
  console.log(
    cpu ? 'lite' : 'full',
    times.size,
    'capsule poses,',
    triangleTimes.size,
    'triangle poses,',
    'knees, head and arms (mm)',
    [...support, faceGap, armGap].map((d) => Math.round(d * 1000))
  )
}
