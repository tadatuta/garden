import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { bluePeering } from '../src/world/bluePeering.js'
import { blueCurls } from '../src/world/blueCurls.js'
import { blueFair } from '../src/world/blueFair.js'
import { bluePointer } from '../src/world/bluePointer.js'
import { blueFisher } from '../src/world/blueFisher.js'
import { lawnFish } from '../src/world/lawnFish.js'
import { blueCherry } from '../src/world/blueCherry.js'
import { blueHandstand } from '../src/world/blueHandstand.js'
import { blueInverted } from '../src/world/blueInverted.js'
import { surfaceSampler } from '../src/world/sculpt.js'
import { terrainY } from '../src/world/grove.js'
import { blueTaster } from '../src/world/blueTaster.js'
import { person } from '../src/world/people.js'
import { perform } from '../src/world/rig.js'
import { randomSeed } from '../src/paint.js'
import { height } from '../src/world/map.js'
import { blueProfile } from '../src/world/blueProfile.js'
import { blueGrapes } from '../src/world/blueGrapes.js'
import { blueFruit, fruitStalk } from '../src/world/blueFruit.js'
import duck, { blueDuckFeet } from '../src/world/scenes/blue.js'
import { surface, partition } from './mesh-contact.mjs'
import { voices, locate } from '../src/acoustics.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const scene = new T.Scene()
  const w = {
    cpu,
    height,
    scene,
    animate: [],
    paints: [],
    cast: Array(486),
    blocks: [],
    after: [],
    r: randomSeed(7934),
    block(...args) {
      this.blocks.push(args)
    },
  }
  w.ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
  const terrain = w.ground.attributes.position
  for (let i = 0; i < terrain.count; i++) terrain.setY(i, height(terrain.getX(i), terrain.getZ(i)))
  const skin = blueFruit(w)
  const rind = surface(skin)
  const sitter = person(w, 841, 886, 1.81, -1.14, 'kneel', 0)
  blueTaster(w, sitter)
  const giver = person(w, 851, 890, 1.81, -0.51, 'sit', 1)
  const offer = blueCherry(w, giver)
  const giving = surface(giver, giver.actor.b)
  const gift = surface(scene.getObjectByName('Вишня между пальцами'))
  const giftRest = offer.fruit().clone()
  partition(giving)
  partition(gift)
  const inverted = person(w, 861, 886, 1.81, 0.12, 'kneel', 2)
  const shell = surface(blueInverted(w, inverted))
  const legs = surface(inverted, inverted.actor.b)
  const inside = partition(shell),
    reach = partition(legs)
  const partner = person(w, 871, 890, 1.81, 0.75, 'sit', 0)
  const crown = blueHandstand(w, partner)
  const holder = blueGrapes(w, person(w, 935, 857, 1.81, -1.14, 'kneel', 0))
  fruitStalk(w, crown, holder)
  const stalk = scene.getObjectByName('Черешок между гроздью и соплодием')
  const receiver = blueProfile(w, person(w, 945, 861, 1.81, -0.51, 'sit', 1), (out) =>
    out.copy(offer.fruit())
  )
  const profile = surface(receiver.o, receiver.b)
  const kneeling = surface(holder.o, holder.b)
  const branch = surface(stalk)
  const cluster = surface(scene.getObjectByName('Наклонённая синяя гроздь'))
  const crosses = partition(profile)
  const rest = partition(kneeling)
  partition(branch)
  partition(cluster)
  const balance = surface(partner, partner.actor.b)
  const weight = surface(scene.getObjectByName('Янтарно-розовое соплодие над пятками'))
  const palms = partition(balance)
  partition(weight)
  const flankMesh = lawnFish(w)
  const fish = surface(flankMesh)
  w.cast.length = 550
  const hidden = blueFisher(w, person(w, 927, 800, 1.99, -0.5, 'stand', 0))
  const dark = person(w, 898, 794, 1.99, 0.2, 'open', 3)
  bluePointer(w, dark)
  const pointing = surface(dark, dark.actor.b)
  const points = partition(pointing)
  const peering = bluePeering(w, person(w, 917, 815, 1.99, 0, 'kneel', 2))
  const fair = blueFair(w, person(w, 928, 788, 1.99, 0, 'sit', 0))
  const curled = blueCurls(w, person(w, 883, 805, 1.99, 0, 'stand', 1))
  const curls = surface(curled.o, curled.b)
  const far = partition(curls)
  const behind = surface(peering.o, peering.b)
  const seated = surface(fair.o, fair.b)
  const peer = partition(behind)
  const sits = partition(seated)
  // These patches share the final skinned vertices of the pointing figure.
  // The far elbow used to fold through the back during the gesture.
  const patch = (ids) => ({ tris: pointing.tris.filter(({ bone }) => ids.includes(bone)), skin() {} })
  const back = patch([1, 2])
  const forearms = patch([14, 15, 17, 18])
  const torso = partition(back)
  partition(forearms)
  const arm = surface(hidden, hidden.actor.b)
  partition(arm)
  const flankTop = flankMesh.geometry
    .clone()
    .applyMatrix4(flankMesh.matrixWorld)
    .rotateX(Math.PI / 2)
  const fishHeight = surfaceSampler(flankTop, -38.1, -37)
  flankTop.dispose()
  w.cast = w.cast.filter(Boolean)
  const flank = partition(fish)
  const guest = surface(sitter, sitter.actor.b)
  const touch = partition(guest)
  duck(w)
  scene.updateMatrixWorld()
  const at = (name) => scene.getObjectByName(name)
  const pos = (o) => o.getWorldPosition(new T.Vector3())
  const head = at('Движение головы утки')
  const sources = voices(w)
  for (const a of [dark.actor, peering, fair, curled]) {
    const { face } = a.body
    const source = sources.find((s) => s.actor === a)
    assert.deepEqual(source.cue, [face.breathPeriod, face.breathAt - 0.29])
    assert.equal(source.bone, a.b[face.slot])
  }
  const voice = sources.filter((s) => s.object === head)
  assert.equal(voice.length, 1)
  const [period, cue] = voice[0].cue
  assert.equal(cue, 5.45)
  const berry = at('Ягода между створками клюва')
  const beak = [at('Контакт ягоды с верхней створкой'), at('Контакт ягоды с нижней створкой')]
  const feet = [at('Опора ближней лапы утки'), at('Опора дальней лапы утки')]
  const supports = blueDuckFeet().map((p) => new T.Vector3(...p))
  const eye = new T.Vector3(-3, 4, 38)
  const q = new T.Vector3()
  const body = at('Пёстрая утка на синем плоде')
  const test = partition(rind)
  const parts = []
  body.traverse((o) => {
    if (o.isMesh) parts.push(surface(o))
  })
  for (const m of parts) partition(m)
  rind.skin()
  fish.skin()
  let minimum = Infinity
  for (const { x, y, z } of fish.points) minimum = Math.min(minimum, y - terrainY(w.ground, x, z))
  assert(Math.abs(minimum - 0.003) < 0.0001, 'Fish on slope ' + minimum)
  assert(!flank(rind), 'Fish crossed the rind')
  shell.skin()
  for (const point of supports) {
    let gap = Infinity
    for (const { tri } of rind.tris)
      gap = Math.min(gap, tri.closestPointToPoint(point, q).distanceTo(point))
    assert(gap < 0.005, 'Unseated foot ' + gap)
  }
  const reference = pos(berry)
  for (let k = 0; k <= 480; k++) {
    const t = (period * k) / 240
    for (const fn of w.animate) fn(t, eye)
    scene.updateMatrixWorld()
    perform(w, t, eye)
    scene.updateMatrixWorld()
    if (k % 10 === 0) {
      arm.skin()
      let handGap = Infinity
      for (const { tri, bone } of arm.tris)
        if (bone === 18 || bone === 26)
          for (const p of [tri.a, tri.b, tri.c])
            handGap = Math.min(handGap, p.y - fishHeight(p.x, -p.z, 0))
      assert(handGap >= 0 && handGap < 0.006, 'Palm left the pale fish by ' + handGap)
      curls.skin()
      behind.skin()
      seated.skin()
      pointing.skin()
      back.skin()
      forearms.skin()
      profile.skin()
      kneeling.skin()
      branch.skin()
      cluster.skin()
      giving.skin()
      gift.skin()
      guest.skin()
      legs.skin()
      balance.skin()
      weight.skin()
      for (const figure of [legs, balance])
        for (const bone of [15, 18]) {
          let ground = Infinity
          for (const { tri, bone: id } of figure.tris)
            if (id === bone)
              for (const v of [tri.a, tri.b, tri.c])
                ground = Math.min(ground, v.y - terrainY(w.ground, v.x, v.z))
          assert(ground >= 0 && ground < 0.006, 'Palm at ' + ground)
        }
      const hit =
        test(curls) ??
        far(behind) ??
        far(seated) ??
        far(pointing) ??
        far(giving) ??
        far(profile) ??
        test(behind) ??
        test(seated) ??
        peer(seated) ??
        peer(pointing) ??
        peer(giving) ??
        peer(profile) ??
        peer(kneeling) ??
        sits(pointing) ??
        sits(giving) ??
        sits(profile) ??
        sits(kneeling) ??
        sits(cluster) ??
        torso(forearms) ??
        test(pointing) ??
        points(giving) ??
        points(profile) ??
        points(kneeling) ??
        crosses(giving) ??
        crosses(gift) ??
        crosses(kneeling) ??
        crosses(cluster) ??
        rest(branch) ??
        rest(giving) ??
        test(kneeling) ??
        test(profile) ??
        test(giving) ??
        touch(giving) ??
        inside(giving) ??
        reach(giving) ??
        test(gift) ??
        test(arm) ??
        flank(arm) ??
        touch(arm) ??
        reach(arm) ??
        inside(arm) ??
        flank(legs) ??
        flank(balance) ??
        test(guest) ??
        inside(legs) ??
        test(legs) ??
        touch(legs) ??
        touch(shell) ??
        palms(legs) ??
        palms(shell) ??
        palms(weight)
      if (hit) assert.fail(hit.b + ' crosses the seat at ' + t + ' ' + hit.point.toArray())
      if (!k) {
        // Both knees and both insteps are hidden by the painted rim. Probe
        // the actual crown including every stud, on each level of detail.
        const top = skin.geometry
          .clone()
          .applyMatrix4(skin.matrixWorld)
          .rotateX(Math.PI / 2)
        const heightAt = surfaceSampler(top, -35, -32.75)
        // The thigh seam belongs to the pelvis on the new seated rig.
        // Probe its contact behind the elbow, away from the raised studs.
        let seatGap = Infinity
        for (const { tri, bone } of giving.tris) {
          if (bone !== 1) continue
          for (const p of [tri.a, tri.b, tri.c, tri.getMidpoint(q)])
            if (p.z >= 32.76 && p.z < 33.75) seatGap = Math.min(seatGap, p.y - heightAt(p.x, -p.z, 0))
        }
        assert(seatGap > 0 && seatGap < 0.008, 'Cherry giver lost seat by ' + seatGap)
        for (const bones of [[19, 20], [21], [22, 23], [24]]) {
          let clearance = Infinity
          for (const { tri, bone } of kneeling.tris) {
            if (!bones.includes(bone)) continue
            // The boss can support the middle of an edge even when both
            // end vertices stand clear of its narrow crown.
            const check = ({ x, y, z }) => {
              clearance = Math.min(clearance, y - heightAt(x, -z, 0))
            }
            check(tri.getMidpoint(q))
            for (const [a, b] of [
              [tri.a, tri.b],
              [tri.b, tri.c],
              [tri.c, tri.a],
            ])
              for (const t of [0, 0.25, 0.5, 0.75]) check(q.lerpVectors(a, b, t))
          }
          assert(clearance >= 0 && clearance < 0.006, 'Lost knee or foot ' + bones + ' by ' + clearance)
        }
        const fold = surfaceSampler(top, -33, -28.5)
        for (const [mesh, bones] of [
          [curls, [20, 21, 23, 24]],
          [pointing, [20, 21, 23, 24]],
          [behind, [20, 21, 23, 24]],
          [seated, [1, 21, 24]],
        ])
          for (const bone of bones) {
            let gap = Infinity
            for (const { bone: id, tri } of mesh.tris)
              if (id === bone)
                for (const v of [tri.a, tri.b, tri.c]) gap = Math.min(gap, v.y - fold(v.x, -v.z, 0))
            assert(gap >= 0 && gap < 0.016, 'Rear fold at ' + bone + ' by ' + gap)
          }
        top.dispose()
        const probe = new T.Vector3()
        // Check the two ledges separately to distinguish a wrist hovering
        // above the blue skin from contact at the back of the pelvis.
        for (const [bone, x, y, z] of [
          [1, -3.64, 3.742, 36.136],
          [18, -3.747, 3.664, 35.852],
        ]) {
          let gap = Infinity
          const peak = new T.Vector3(x, y, z)
          for (const point of rind.points) {
            if (point.distanceToSquared(peak) > 0.005) continue
            for (const item of guest.tris) {
              if (item.bone !== bone) continue
              gap = Math.min(gap, item.tri.closestPointToPoint(point, probe).distanceTo(point))
            }
          }
          assert(gap < 0.008, 'Lost support at joint ' + bone + ' gap ' + gap)
        }
      }
      let gap = Infinity
      const p = pos(berry)
      for (const { tri } of guest.tris)
        gap = Math.min(gap, tri.closestPointToPoint(p, q).distanceTo(p) - 0.0891)
      assert(gap > 0, 'Berry enters the face at ' + t)
      if (!(k % 240)) assert(gap < 0.021, 'Missed offered berry ' + gap)
    }
    const tip = new T.Vector3(0, 1, 0).applyMatrix4(stalk.matrixWorld)
    assert(holder.grapeStem(q, t).distanceTo(tip) < 1e-6, 'Stalk detached at ' + t)
    assert(holder.grapeHold(q, t).distanceTo(holder.grapeHold(new T.Vector3())) < 1e-6)
    if (!(k % 240)) assert(pos(berry).distanceTo(reference) < 1e-6)
    for (const tip of beak) assert(Math.abs(pos(berry).distanceTo(pos(tip)) - 0.0891) < 1e-6)
    for (const [i, foot] of feet.entries()) assert(pos(foot).distanceTo(supports[i]) < 1e-7)
    assert(locate(voice[0], q).distanceTo(head.localToWorld(new T.Vector3(-7.35, -3.35, 0))) < 1e-6)
    if (k % 10 === 0)
      for (const m of parts) {
        m.skin()
        const hit = test(m) ?? touch(m) ?? reach(m) ?? inside(m) ?? palms(m)
        if (hit) assert.fail(hit.b + ' crossed ' + hit.a + ' at ' + t + ' ' + hit.point.toArray())
      }
  }
  for (const cycle of [0, 1, 2]) {
    const t = cycle * offer.period
    perform(w, t, eye)
    scene.updateMatrixWorld()
    profile.skin()
    let lipGap = Infinity
    for (const { tri, bone } of profile.tris)
      if (bone === 3 || bone === 11)
        lipGap = Math.min(
          lipGap,
          tri.closestPointToPoint(giftRest, q).distanceTo(giftRest) - offer.radius
        )
    assert(lipGap > 0 && lipGap < 0.022, 'Gap to offered cherry ' + lipGap)
    assert(offer.fruit().distanceTo(giftRest) < 1e-6, 'Offered cherry drifted')
    const { arms } = giver.actor.body
    for (const { id, elbow, wrist } of arms) {
      for (const [joint, p] of [
        [id, elbow],
        [id + 1, wrist],
      ]) {
        const atJoint = (j) => new T.Vector3(...p).applyMatrix4(giver.actor.b[j])
        assert(atJoint(joint).distanceTo(atJoint(joint + 1)) < 1e-6, 'Giver lost contact at ' + joint)
      }
    }
  }
  console.log(
    cpu ? 'lite' : 'full',
    'both feet supported, berry held by both jaws, two cycles, voice follows skull'
  )
}
