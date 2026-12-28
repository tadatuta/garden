import assert from 'node:assert/strict'
import { Line3, Scene, Vector3 } from 'three'
import { locate, voices } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { terrainY } from '../src/world/grove.js'
import { height } from '../src/world/map.js'
import { perform } from '../src/world/rig.js'
import { assertClear, crossing, failPose, partition, surface } from './lib/contacts.mjs'
import { limbContacts } from './lib/limbs.js'
import { terrain } from './lib/terrain.mjs'
import { billStudy } from './lib/west-bill.js'
import { shoulderContact } from './mesh-contact.mjs'

function region(mesh, bones) {
  const part = { tris: mesh.tris.filter((face) => bones.includes(face.bone)), skin() {} }
  const hit = partition(part, true)
  return { part, hit }
}

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    height,
    scene: new Scene(),
    cast: [],
    blocks: [],
    paints: [],
    ground: terrain(),
    nextGlance: Infinity,
    block(...dimensions) {
      this.blocks.push(dimensions)
    },
  }
  const shift = cpu ? 0 : 2
  const { red, runner, bird, hare } = billStudy(w)
  assert.equal(red.actor.id, 523 + shift)
  assert.equal(hare.actor.key, 'garden/bill-hare')
  const rider = surface(red, red.actor.b)
  const shell = surface(red.shell)
  const fur = surface(hare, hare.actor.b)
  const a = runner.actor
  const {
    b,
    body: { face },
  } = a
  assert.equal(a.id, 524 + shift)
  assert.equal(a.key, 'garden/@572,435')
  assert.equal(bird.actor.id, 610 + shift)
  assert(a.carrier)
  assert.deepEqual(w.blocks[a.collider].slice(0, 2), [runner.position.x, runner.position.z])
  const sound = voices(w).find((sound) => sound.actor === a)
  assert(sound)
  assert.equal(sound.bone, b[face.slot])
  assert.deepEqual(sound.cue, [face.breathPeriod, face.breathAt - 0.29])

  const human = surface(runner, b)
  const bill = surface(bird, bird.actor.b, (a, b, c) => Math.max(a.x, b.x, c.x) > 2.15)
  const birdSurface = surface(bird, bird.actor.b)
  const hitBird = partition(birdSurface)
  partition(human)
  partition(bill)
  const neck = region(human, [3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  const arms = region(human, [13, 14, 15, 16, 17, 18, 25, 26])
  const raised = region(human, [13, 14, 15, 25])
  const free = region(human, [16, 17, 18, 26])
  const planted = region(human, [19, 20, 21])
  const lifted = region(human, [22, 23, 24])
  const hips = region(human, [1, 2])
  const shins = region(human, [20, 21, 23, 24])
  const parts = [neck, arms, raised, free, planted, lifted, hips, shins]
  const pairs = [
    [neck, arms],
    [raised, free],
    [planted, lifted],
    [hips, shins],
    [arms, shins],
  ]
  const fold = shoulderContact(human)
  const point = new Vector3(),
    lip = new Vector3(),
    startLip = new Vector3()
  const stageEye = new Vector3(-27.95, 2.68, -19.85)
  const sceneOrigin = runner.position.clone()
  const stage = a.key
  const period = face.breathPeriod
  const palm = runner.userData.grip.palm
  const tips = runner.userData.grip.fingertips
  const distances = [Infinity, Infinity, Infinity, Infinity, Infinity]
  const singleVertex = (xyz, joint) =>
    new Vector3(...xyz).applyMatrix4(b[joint]).applyMatrix4(runner.matrixWorld)
  const above = (p) => p.y - terrainY(w.ground, p.x, p.z)
  const isNear = (t) => t % period > 3.11 && t % period < 6.4
  const nearBill = bill.tris.filter(({ tri }) => tri.a.x > 2.7 && tri.a.x < 3.15)
  const capsule = new Line3()
  let closestPalm = Infinity,
    furthestPalm = 0,
    plantedGap = Infinity,
    liftedGap = Infinity,
    breathTravel = 0
  let opening = 0,
    glanceTravel = 0,
    baseline
  const samples = new Set(Array.from({ length: 145 }, (_, i) => (i * period) / 72))
  for (const event of [2.31, 5.12, 8.07, 8.48, 8.98, 11.91, 12.34, 12.65, 3.65, 4.22, 5.38]) {
    samples.add(event)
    samples.add(event + period)
  }
  w.scene.updateMatrixWorld()
  shell.skin()
  for (const t of Array.from(samples).sort((a, b) => a - b)) {
    const phase = t % period
    a.noticedAt = isNear(t) ? t - phase + 3.11 : undefined
    perform(w, t, stageEye)
    human.skin()
    birdSurface.skin()
    bill.skin()
    for (const { part } of parts) part.skin()
    const check = (message, condition, position = runner.position) => {
      if (!condition) failPose(message, t, [stage, bird.actor.key], position)
    }

    check('Runner changed position', runner.position.distanceToSquared(sceneOrigin) < 1e-14)
    // The pairwise studies cover each contact with the bird. Check the
    // space between the three neighbours as they move together.
    rider.skin()
    fur.skin()
    for (const other of [rider, shell]) {
      assertClear(crossing(other, fur), t)
      assertClear(crossing(other, human), t)
    }
    assertClear(crossing(fur, human), t)
    assertClear(hitBird(human), t)
    assertClear(fold(), t)
    for (const [a, b] of pairs) assertClear(a.hit(b.part), t)
    for (const p of human.points) check('Runner penetrated terrain', above(p) > -0.0005, p)
    function lowest(bone) {
      let lowest = Infinity
      for (const { tri, bone: slot } of human.tris)
        if (slot === bone) lowest = Math.min(lowest, above(tri.a), above(tri.b), above(tri.c))
      return lowest
    }
    const support = lowest(21)
    const swing = lowest(24)
    check('Right foot lost its contact', support < 0.003)
    check('Left toes lost ground clearance', swing > 0.025 && swing < 0.075)
    plantedGap = Math.min(plantedGap, support)
    liftedGap = Math.min(liftedGap, swing)

    function distance([first, last]) {
      let minimum = Infinity
      for (let i = first; i < last; i++) {
        const p = human.points[i]
        for (const { tri } of nearBill) {
          if (Math.abs(tri.a.x - p.x) > 0.13) continue
          tri.closestPointToPoint(p, point)
          minimum = Math.min(minimum, p.distanceTo(point))
        }
      }
      return minimum
    }
    const touch = distance(palm)
    check('Palm lost contact with the underside of the bill', touch < 0.0015)
    closestPalm = Math.min(closestPalm, touch)
    furthestPalm = Math.max(furthestPalm, touch)
    for (const [i, region] of tips.entries()) {
      const clearance = distance(region)
      check('Fingertip lacked clearance from the bill', Number.isFinite(clearance) && clearance > 0.0005)
      distances[i] = Math.min(distances[i], clearance)
    }

    for (const { id, shoulder, elbow, wrist } of a.body.arms) {
      for (const [joint, start, finish, radius] of [
        [id, shoulder, elbow, 0.052],
        [id + 1, elbow, wrist, 0.038],
      ]) {
        capsule.start.copy(singleVertex(start, joint))
        capsule.end.copy(singleVertex(finish, joint))
        const endpoint = singleVertex(finish, joint + 1)
        check('Discontinuous arm joint', capsule.end.distanceTo(endpoint) < 0.017, endpoint)
        check(
          'Stretched arm',
          capsule.distance() <
            new Vector3(...start).distanceTo(new Vector3(...finish)) * runner.scale.y * 1.055
        )
        for (const { tri } of nearBill) {
          for (const p of [tri.a, tri.b, tri.c]) {
            capsule.closestPointToPoint(p, true, point)
            check('Bill entered the arm capsule', p.distanceTo(point) > radius, point)
          }
        }
      }
    }
    limbContacts([a], (_actor, _other, kind, depth, at) => {
      check('Runner capsule overlap ' + kind + ' ' + depth, depth <= 0.005, at)
    })

    locate(sound, lip)
    const expected = new Vector3(0, -0.49, 0.73).multiplyScalar(face.h).applyMatrix4(face.frame)
    expected.applyMatrix4(b[face.slot]).applyMatrix4(runner.matrixWorld)
    check('Voice drifted from the moving lips', lip.distanceToSquared(expected) < 1e-12, lip)
    if (t === 0) {
      startLip.copy(lip)
      baseline = b.map((m) => m.clone())
      opening = b[face.slot + 8].elements[13]
    }
    breathTravel = Math.max(breathTravel, lip.distanceTo(startLip))
    if (phase === 0)
      for (const [i, m] of b.entries())
        assert(m.elements.every((v, j) => Math.abs(v - baseline[i].elements[j]) < 1e-9))
    if (t === 4.22) glanceTravel = lip.distanceTo(startLip)
    if (t === 8.48) assert(Math.abs(b[face.slot + 8].elements[13] - opening) > 0.004)
  }
  assert(breathTravel > 0.01)
  assert(glanceTravel > 0.02)
  assert.equal(a.noticedAt, undefined)
  const format = (x) => Number((x * 1000).toFixed(2))
  console.log(cpu ? 'lite' : 'full', samples.size, 'poses', period * 2, 's', {
    palm: [closestPalm, furthestPalm].map(format),
    fingertips: distances.map(format),
    feet: [plantedGap, liftedGap].map(format),
    voice: format(breathTravel),
  })
}
