import assert from 'node:assert/strict'
import { Line3, Mesh, PerspectiveCamera, Ray, Scene, Vector3 } from 'three'
import { voices, locate } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { arrange } from '../src/world/arrangement.js'
import { terrainY } from '../src/world/grove.js'
import { framing } from '../src/world/framing.js'
import { entrance, height } from '../src/world/map.js'
import { perform } from '../src/world/rig.js'
import { terrain } from './lib/terrain.mjs'
import { assertClear, failPose, partition, surface } from './lib/contacts.mjs'
import { westernShow } from './lib/west-audience.mjs'

const floor = terrain()
const at = (p) => terrainY(floor, p.x, p.z)
const v = () => new Vector3()

// The tips of the pink buds used to fall outside a portrait phone.
// Check the shot on foot as well as the narrower studio lens.
function checkFrame(parts) {
  const view = entrance('circle', 'canopy')
  const lens = framing('circle', view)
  const projected = v()
  for (const [ratio, angle] of [[16 / 9], [9 / 19.5], [16 / 9, 47]]) {
    const camera = new PerspectiveCamera(angle ?? lens.angle(ratio), ratio, 0.04, 320)
    camera.position.set(view.x, terrainY(floor, view.x, view.z) + 1.61, view.z)
    camera.rotation.set(view.pitch, view.yaw, 0, 'YXZ')
    camera.updateMatrixWorld()
    for (const part of parts)
      for (const point of part.points) {
        projected.copy(point).project(camera)
        if (Math.max(Math.abs(projected.x), Math.abs(projected.y)) > 0.97 || Math.abs(projected.z) > 1)
          failPose('Canopy clipped at aspect ' + ratio, 0, ['circle/canopy'], point)
      }
  }
}

function inspect(mesh, bones, accepts = () => true) {
  const patch = {
    tris: mesh.tris.filter(({ bone, tri }) => bones.includes(bone) && accepts(tri)),
    skin() {},
  }
  return { patch, crosses: partition(patch, true) }
}

function insideSupports(point, supports, t, key) {
  // A support polygon contains the projected mass when none of its
  // outer edges separates the load from both of the other contacts.
  const side = (a, b, c) => (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)
  for (const [i, a] of supports.entries())
    for (const b of supports.slice(i + 1)) {
      const others = supports.filter((p) => p !== a && p !== b).map((p) => side(a, b, p))
      if (others.every((d) => d >= 0) && side(a, b, point) < 0.008)
        failPose('Load outside the grounded limbs', t, [key], point)
      if (others.every((d) => d <= 0) && side(a, b, point) > -0.008)
        failPose('Load outside the grounded limbs', t, [key], point)
    }
}

function lineOfSight(from, to, mesh) {
  const direction = to.clone().sub(from)
  const distance = direction.lengthSq()
  const ray = new Ray(from, direction.normalize())
  const hit = v()
  return !mesh.tris.some(
    ({ tri }) =>
      ray.intersectTriangle(tri.a, tri.b, tri.c, false, hit) && hit.distanceToSquared(from) < distance
  )
}

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    height,
    scene: new Scene(),
    cast: [],
    paints: [],
    animate: [],
    blocks: [],
    ground: floor,
    block(...args) {
      this.blocks.push(args)
    },
  }
  const { seats, dome, crawler: o, hanger } = westernShow(w)
  arrange(w)
  w.scene.updateMatrixWorld()
  const a = o.actor
  const { face, legs, arms } = a.body
  assert.equal(a.id, cpu ? 521 : 523)
  assert(a.carrier)
  assert.deepEqual(w.blocks[a.collider].slice(0, 2), [o.position.x, o.position.z])
  assert(w.blocks.some(([x, z, radius]) => x === o.position.x && z === o.position.z && radius >= 1.04))
  assert.equal(a.study(0).fix, a.study(face.breathPeriod).fix)
  const voice = voices(w).find((s) => s.actor === a)
  assert.equal(voice.bone, a.b[face.slot])
  assert.deepEqual(voice.cue, [face.breathPeriod, face.breathAt - 0.29])

  const shell = surface(dome)
  const shellHit = partition(shell)
  shell.skin()
  const padding = surface(a.domeSupport)
  padding.skin()
  const half = padding.tris.length / 2
  const braces = [padding.tris.slice(0, half), padding.tris.slice(half)].map((tris, i) => {
    const support = { tris, skin() {} }
    const hit = partition(support)
    support.skin()
    if (!shellHit(support)) failPose('A detached internal brace', 0, [a.key, dome.name, i], o.position)
    return hit
  })
  const mesh = surface(o, a.b)
  const meshHit = partition(mesh)
  mesh.skin()
  const ground = surface(new Mesh(floor), undefined, (...vertices) =>
    vertices.some((p) => Math.abs(p.x - o.position.x) < 2.6 && Math.abs(p.z - o.position.z) < 2.6)
  )
  const groundHit = partition(ground)
  ground.skin()
  const groups = [
    [13, 15],
    [16, 18],
    [19, 21],
    [22, 24],
    [3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  ].map((bones) => inspect(mesh, bones))
  const trunk = inspect(mesh, [0])
  const shoulders = inspect(
    mesh,
    [13, 16],
    ({ a, b, c }) => Math.max(a.y, b.y, c.y) < o.position.y + 0.383
  )
  const knees = inspect(mesh, [19, 22], ({ a, b, c }) => Math.max(a.y, b.y, c.y) < o.position.y + 0.306)
  const acrobat = surface(hanger, hanger.actor.b)
  const overhead = partition(acrobat)
  const seatSurfaces = seats.map((seat) => {
    const skin = surface(seat, seat.actor.b)
    return { skin, hit: partition(skin) }
  })
  const probes = []
  for (const { thigh, hip, knee, ankle } of legs) {
    probes.push([
      { bone: thigh, from: hip, to: knee, radius: 0.067 },
      { bone: thigh + 1, from: knee, to: ankle, radius: 0.047 },
    ])
  }
  for (const { id, shoulder, elbow, wrist, knuckle } of arms) {
    probes.push([
      { bone: id, from: shoulder, to: elbow, radius: 0.048 },
      { bone: id + 1, from: elbow, to: wrist, radius: 0.035 },
      { bone: id + 2, from: wrist, to: knuckle, radius: 0.029 },
    ])
  }
  const lines = probes.map((items) => items.map(() => new Line3()))
  const contactBones = [15, 18, 19, 22, 21, 24]
  let greatestClearance = 0
  const eye = o.position.clone().add(new Vector3(1.43, 1.22, 2.35))
  const firstSound = v(),
    sound = v(),
    point = v(),
    other = v(),
    mouth = v()
  const joint = v(),
    facePoint = v().set(-0.26, face.eyeline, 0.74).multiplyScalar(face.h).applyMatrix4(face.frame)
  const interval = face.breathPeriod / 72
  let travel = 0,
    opens = 0,
    lids = 0,
    glance = 0,
    chest = 0
  let lowest = Infinity
  for (let i = 0; i <= 144; i++) {
    const t = i * interval
    if (i === 13 || i === 84) a.noticedAt = t
    if (i === 72) eye.set(o.position.x + 2.65, o.position.y + 1.16, o.position.z + 2.04)
    perform(w, t, eye)
    w.scene.updateMatrixWorld()
    for (const [j, items] of probes.entries())
      for (const [k, { bone, from, to }] of items.entries()) {
        lines[j][k].start.fromArray(from).applyMatrix4(a.b[bone]).applyMatrix4(o.matrixWorld)
        lines[j][k].end.fromArray(to).applyMatrix4(a.b[bone]).applyMatrix4(o.matrixWorld)
      }
    for (const [j, items] of probes.entries())
      for (const [k, p] of items.entries())
        for (let l = j + 1; l < probes.length; l++)
          for (const [m, q] of probes[l].entries()) {
            const threshold = p.radius + q.radius
            if (lines[j][k].distanceSqToLine3(lines[l][m], point, other) < threshold ** 2)
              failPose(
                'Separate limbs overlap at their capsule probes',
                t,
                [a.key, p.bone, q.bone],
                point
              )
          }

    locate(voice, sound)
    if (i === 0) firstSound.copy(sound)
    travel = Math.max(travel, firstSound.distanceTo(sound))
    const mouthY = mouth.set(0, -0.49, 0.73).multiplyScalar(face.h).applyMatrix4(face.frame)
    joint.copy(mouthY).applyMatrix4(a.b[11]).applyMatrix4(o.matrixWorld)
    mouthY.applyMatrix4(a.b[3]).applyMatrix4(o.matrixWorld)
    opens = Math.max(opens, mouthY.distanceTo(joint))
    chest = Math.max(chest, Math.abs(a.b[31].elements[7]))
    for (const [slot, record] of [
      [4, true],
      [5, false],
    ]) {
      joint.copy(facePoint).applyMatrix4(a.b[slot]).applyMatrix4(o.matrixWorld)
      point.copy(facePoint).applyMatrix4(a.b[3]).applyMatrix4(o.matrixWorld)
      if (record) lids = Math.max(lids, joint.distanceTo(point))
      else if (i >= 13 && i < 21) glance = Math.max(glance, joint.distanceTo(point))
    }
    if (i === 0 || i === 72 || i === 144) {
      point.copy(facePoint).applyMatrix4(a.b[3]).applyMatrix4(o.matrixWorld)
      if (!lineOfSight(eye, point, shell))
        failPose('The near eye is hidden by the slit', t, [a.key, dome.name], point)
    }

    if (i % 2) continue
    mesh.skin()
    for (const region of [...groups, trunk, shoulders, knees]) region.patch.skin()
    assertClear(shellHit(mesh), t)
    assertClear(groundHit(mesh), t)
    for (const [j, first] of groups.entries())
      for (const second of groups.slice(j + 1)) assertClear(first.crosses(second.patch), t)
    assertClear(trunk.crosses(shoulders.patch), t)
    assertClear(trunk.crosses(knees.patch), t)
    acrobat.skin()
    if (!i) checkFrame([shell, mesh, acrobat])
    assertClear(overhead(mesh), t)
    for (const { skin, hit } of seatSurfaces) {
      skin.skin()
      assertClear(hit(mesh), t)
      assertClear(hit(acrobat), t)
      assertClear(hit(shell), t)
    }
    for (const hit of braces)
      if (!hit(trunk.patch))
        failPose('The lining lifted off one of the shoulder blades', t, [a.key, dome.name], o.position)

    const contacts = new Map()
    for (const { bone, tri } of mesh.tris)
      for (const p of [tri.a, tri.b, tri.c]) {
        const rise = p.y - at(p)
        if (rise < lowest) lowest = rise
        if (rise < 0) failPose('Crawler below the terrain', t, [a.key, bone], p)
        if (rise < (contacts.get(bone)?.rise ?? Infinity)) contacts.set(bone, { rise, p })
      }
    const supports = []
    for (const [j, bone] of contactBones.entries()) {
      const { rise, p } = contacts.get(bone)
      if (rise > 0.01) failPose('Ground support lifted', t, [a.key, bone, rise], p)
      greatestClearance = Math.max(greatestClearance, rise)
      if (j < 4) supports.push(p)
    }
    insideSupports(o.position.clone().add(new Vector3(0.085, 0.7, 0.088)), supports, t, a.key)
  }
  assert(travel > 0.005 && opens > 0.003 && lids > 0.003 && glance > 0.003 && chest > 0.35)
  console.log(
    cpu ? 'lite' : 'full',
    `145 capsule poses and 73 mesh poses in ${2 * face.breathPeriod} seconds`,
    `ground clearance ${(lowest * 1000).toFixed(2)}–${(greatestClearance * 1000).toFixed(2)} mm`
  )
}
