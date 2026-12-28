import { BufferAttribute, Euler, Group, Matrix4, Quaternion, Sphere, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp, color } from '../paint.js'
import { expression } from './acting.js'
import { Model } from './art.js'
import { hand } from './extremities.js'
import { person } from './people.js'
import { portrait } from './portrait.js'
import { assign, bind, blink, pivot, pulse } from './rig.js'
import { placeParts, rings, surfaceSampler } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const period = 10.8
const size = 1.81
const skin = 0xecd5b7
const lipTarget = new Vector3(-2.922, 7.483, 33.89)
const offeredCherry = new Vector3(-2.993, 7.475, 33.877)
const handAxis = new Vector3(0.26, -0.172, 0.95).normalize()
const up = new Vector3(0, 1, 0)
const identity = new Matrix4()
const point = (xyz) => new Vector3(...xyz)

function frame(at, direction, normal) {
  const y = direction.clone().normalize()
  const x = new Vector3().crossVectors(y, normal).normalize()
  const z = new Vector3().crossVectors(x, y)
  return new Matrix4().makeBasis(x, y, z).setPosition(at)
}

function hinge(start, middle, end, id, roll = true) {
  const a = point(start),
    b = point(middle),
    c = point(end)
  const normal = (p, q, r) => q.clone().sub(p).cross(r.clone().sub(q)).normalize()
  const n = normal(a, b, c)
  const first = frame(a, b.clone().sub(a), n).invert()
  const second = frame(b, c.clone().sub(b), n).invert()
  const upper = a.distanceTo(b),
    lower = b.distanceTo(c)
  const upperBind = b.clone().sub(a).normalize(),
    lowerBind = c.clone().sub(b).normalize()
  return {
    start: a,
    end: c,
    bend(from, to, bias) {
      const axis = to.clone().sub(from)
      const distance = axis.length()
      axis.divideScalar(distance)
      const on = (upper * upper - lower * lower + distance * distance) / (2 * distance)
      const across = bias.clone().sub(from)
      across.addScaledVector(axis, -across.dot(axis)).normalize()
      return from
        .clone()
        .addScaledVector(axis, on)
        .addScaledVector(across, Math.sqrt(Math.max(0, upper * upper - on * on)))
    },
    set(bones, from, joint, to) {
      const upperAxis = joint.clone().sub(from).normalize()
      const lowerAxis = to.clone().sub(joint).normalize()
      if (roll) {
        const side = normal(from, joint, to)
        bones[id].copy(frame(from, upperAxis, side)).multiply(first)
        bones[id + 1].copy(frame(joint, lowerAxis, side)).multiply(second)
      } else {
        // Carry the quadriceps and the two sides of the calf around the
        // bend without turning the rear of the thigh out of the pelvis.
        const swing = new Quaternion().setFromUnitVectors(upperBind, upperAxis)
        const calf = new Quaternion().setFromUnitVectors(
          lowerBind.clone().applyQuaternion(swing),
          lowerAxis
        )
        bones[id]
          .makeRotationFromQuaternion(swing)
          .setPosition(from.clone().sub(a.clone().applyQuaternion(swing)))
        calf.multiply(swing)
        bones[id + 1]
          .makeRotationFromQuaternion(calf)
          .setPosition(joint.clone().sub(b.clone().applyQuaternion(calf)))
      }
    },
  }
}

// Keep the joined arm and neck skin, including triangles which share the
// wrist and head joints, and replace the disconnected portrait and hands.
function bodyMesh(source) {
  const g = source.clone()
  const ids = g.attributes.joints
  const links = Uint32Array.from({ length: ids.count }, (_, i) => i)
  const root = (i) => {
    while (links[i] !== i) {
      links[i] = links[links[i]]
      i = links[i]
    }
    return i
  }
  const triangles = source.index.array
  for (let i = 0; i < triangles.length; i += 3) {
    const a = root(triangles[i])
    links[root(triangles[i + 1])] = a
    links[root(triangles[i + 2])] = a
  }
  const torso = root(triangles[0])
  const keep = (i) => {
    const slot = ids.getX(i)
    return root(i) === torso || (slot >= 19 && slot <= 24)
  }
  const map = new Map(),
    index = []
  for (let i = 0; i < triangles.length; i += 3) {
    const corners = [triangles[i], triangles[i + 1], triangles[i + 2]]
    if (!corners.some(keep)) continue
    for (const old of corners) {
      if (!map.has(old)) map.set(old, map.size)
      index.push(map.get(old))
    }
  }
  g.setIndex(index)
  for (const [name, attr] of Object.entries(source.attributes)) {
    const next = new attr.array.constructor(map.size * attr.itemSize)
    for (const [i, j] of map)
      for (let k = 0; k < attr.itemSize; k++)
        next[j * attr.itemSize + k] = attr.array[i * attr.itemSize + k]
    g.setAttribute(name, new BufferAttribute(next, attr.itemSize, attr.normalized))
  }
  return g
}

function partedMouth(m, face) {
  const h = face.h
  const head = face.frame.clone().multiply(new Matrix4().makeScale(0.975 * h, h, h))
  const inverse = head.clone().invert()
  const skull = m.shapes[0]
  const depth = surfaceSampler(skull.clone().applyMatrix4(inverse), -0.675, -0.373)
  const yCentre = -0.502,
    width = 0.19,
    height = 0.077
  m.shapes = m.shapes.filter((g) => g.attributes.joints.getY(0) !== 10)
  // Recess the facial skin between the lips. The dark opening and the
  // upper tooth line then sit inside the mouth in a three-quarter view.
  const { position, color: pigment } = skull.attributes
  const p = new Vector3()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).applyMatrix4(inverse)
    if (p.z < 0.38) continue
    const r = Math.hypot(p.x / width, (p.y - yCentre) / height)
    const hollow = clamp((1.16 - r) * 4)
    if (!hollow) continue
    p.z -= 0.105 * hollow
    p.applyMatrix4(head)
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(
      i,
      pigment.getX(i) * (1 - 0.32 * hollow),
      pigment.getY(i) * (1 - 0.41 * hollow),
      pigment.getZ(i) * (1 - 0.46 * hollow)
    )
  }
  skull.computeVertexNormals()
  const start = m.shapes.length
  const sides = m.world.cpu ? 27 : 42
  const rim = (a, r, rise) => {
    const x = width * r * Math.sin(a)
    const y = yCentre + height * r * Math.cos(a) - 0.011 * (x / width) ** 2
    return [x, y, depth(x, y, 0.668) + rise]
  }
  rings(
    m,
    7,
    sides,
    (i, a) => rim(a, i / 6, -0.071 + 0.066 * (i / 6) ** 5),
    () => color(0x632e26)
  )
  const lips = rings(
    m,
    8,
    sides,
    (i, a) => rim(a, 0.94 + (0.48 * i) / 7, 0.003 + 0.031 * Math.sin((Math.PI * i) / 7)),
    (_x, y, _z, i) =>
      color(y > yCentre ? 0xa16650 : 0xb77b64).lerp(color(skin), (Math.floor(i / sides) / 7) ** 1.72)
  )
  bind(lips, 3, 11, (_, y) => clamp((yCentre - y) * 8.7))
  m.oval(
    [0.004, yCentre + 0.041, depth(0, yCentre, 0.67) - 0.024],
    [0.131, 0.022, 0.016],
    0xdccab0,
    [],
    15
  )
  assign(m, start, 3)
  placeParts(m, start, face.origin, face.angles, [0.975 * h, h, h])
  return point(rim(Math.PI / 2, 0, 0.022)).applyMatrix4(head)
}

export function blueProfile(w, o, berry) {
  const actor = o.actor
  const source = person(
    {
      ...w,
      scene: new Group(),
      cast: [],
      forms: [],
      poses: new Map(),
      blocks: [],
      block() {},
    },
    actor.u,
    actor.v,
    1,
    0,
    'kneel',
    0,
    0,
    0,
    0,
    false
  )
  const body = { ...source.actor.body }
  const model = new Model(w, actor.u, actor.v, 'Светловолосый человек у вишни')
  portrait(model, body.face.origin, 2, [0, 0, 0], {
    size: 0.122,
    skin,
    wig: 0xb99a6c,
    length: 1.04,
  })
  const face = model.faces[0]
  const lips = partedMouth(model, face)
  const neck = point(face.origin).add(new Vector3(0, -0.103, -0.035))
  body.face = face
  face.breathPeriod = period
  face.breathAt = 5.48
  face.voice = ['sigh', 7.6, 0.051, period, 1.05]
  const { arms, legs, pelvis } = body
  for (const arm of arms) {
    const start = model.shapes.length
    hand(model, [0, -0.1, 0], [0, 0, 0], arm.d, skin, false, 0.31)
    for (const g of model.shapes.slice(start)) g.translate(...arm.wrist)
    assign(model, start, arm.id + 2)
    arm.knuckle = point(arm.wrist).addScaledVector(handAxis, 0.083).toArray()
  }
  for (const g of model.shapes)
    g.setAttribute('art', new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3))
  for (const [key, cached] of w.poses) if (cached === o) w.poses.set(key, o.clone(false))
  o.geometry = mergeGeometries([bodyMesh(source.geometry), model.mesh(w.flesh).geometry])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  o.boundingSphere = new Sphere(new Vector3(0, 0.79, 0), 1.49)
  o.name = model.name
  actor.body = body
  if (actor.collider === w.blocks?.length - 1) {
    w.blocks.pop()
    delete actor.collider
  }

  const { b } = actor
  o.scale.setScalar(size)
  o.rotation.set(0.775, -0.14, 0.065, 'YXZ')
  const rootTurn = new Matrix4().makeRotationFromQuaternion(o.quaternion)
  const inverseTurn = rootTurn.clone().invert()
  const restYaw = -1.43,
    restPitch = 0.025,
    restRoll = -0.029
  const headEuler = new Euler(restPitch, restYaw, restRoll, 'YXZ')
  const headLocal = new Matrix4()
  function turnHead(pitch, yaw, roll, position) {
    headLocal.makeRotationFromEuler(headEuler.set(pitch, yaw, roll, 'YXZ')).premultiply(inverseTurn)
    b[3].copy(headLocal)
    b[3].setPosition(position.clone().sub(neck.clone().applyMatrix4(headLocal)))
  }
  turnHead(restPitch, restYaw, restRoll, neck)
  o.position
    .copy(lipTarget)
    .sub(lips.clone().applyMatrix4(b[3]).multiplyScalar(size).applyQuaternion(o.quaternion))
  o.updateWorldMatrix(true, false)
  const inverse = o.matrixWorld.clone().invert()
  const at = (x, y, z) => new Vector3(x, y, z).applyMatrix4(inverse)
  const direction = (x, y, z) => new Vector3(x, y, z).transformDirection(inverse)

  // The rind hides the lower body. The figure is crouched on the back
  // slope, with each instep following its own strip of the rind.
  const legRest = [
    [at(-2.75, 5.9, 32.11), at(-2.86, 6.67, 32.36), direction(-0.04, -0.83, -0.56)],
    [at(-1.99, 5.609, 32.11), at(-2.02, 6.51, 32.62), direction(0.14, -0.85, -0.52)],
  ]
  for (const [i, leg] of legs.entries()) {
    const chain = hinge(leg.hip, leg.knee, leg.ankle, leg.thigh, false)
    const [ankle, kneePole, along] = legRest[i]
    chain.set(b, chain.start, chain.bend(chain.start, ankle, kneePole), ankle)
    b[leg.thigh + 2]
      .copy(frame(ankle, along, direction(0, 1, 0)))
      .multiply(frame(chain.end, new Vector3(0, 0, -1), up).invert())
  }
  // The fingertips pass on opposite sides of the other wrist. The palm
  // closer to the player lies below the other forearm.
  const rests = [
    [at(-2.495, 7.04, 34.02), at(-2.96, 7.111, 33.98), direction(0.917, -0.135, 0.399)],
    [at(-2.77, 7.064, 34.429), at(-2.19, 7.06, 34.267), direction(-0.96, -0.085, 0.26)],
  ]
  const limbs = arms.map((a) => hinge(a.shoulder, a.elbow, a.wrist, a.id))
  const handBinds = limbs.map((limb) => frame(limb.end, handAxis, up).invert())
  const fruit = new Vector3()
  const look = new Vector3()
  const aim = new Matrix4()
  const headWorld = new Vector3()
  const back = direction(0.76, 0.14, -0.3)
  const above = direction(0, 1, 0)
  const within = (t) => t % period
  actor.focusTarget = (out = new Vector3()) => berry?.(out) ?? out.copy(offeredCherry)
  actor.study = (t) => {
    const phase = within(t)
    const release = pulse(phase, 2.9, 4.34, 6.49, 8.68)
    const wait = pulse(phase, 4.7, 5.55, 7.1, 8.28)
    const returnLook = pulse(phase, 7.14, 7.95, 8.45, 9.62)
    return {
      fix: 0.52 * release + 0.25 * returnLook,
      pitch: 0.055 * release - 0.042 * returnLook,
      yaw: 0.13 * release + 0.023 * returnLook,
      brow: 0.26 * returnLook - 0.09 * wait,
      breath: 0.29 * wait - 0.22 * returnLook,
      part: 0.21 * returnLook,
    }
  }
  function pose(a, t, eye) {
    const beat = within(t)
    const cue = a.study(t)
    const lift = Math.sin((4 * Math.PI * beat) / period)
    const release = pulse(beat, 2.9, 4.34, 6.49, 8.68)
    const notice = eye ? release * pulse(t - (a.noticedAt ?? -50), 0.12, 0.48, 1.1, 2.25) : 0
    pivot(
      b[2],
      identity,
      [0, pelvis + 0.06, 0],
      -0.013 * release + 0.008 * lift,
      0.016 * release,
      -0.013 * release
    )
    const higher = neck
      .clone()
      .applyMatrix4(b[2])
      .addScaledVector(back, 0.016 * release)
    let pitch = restPitch + cue.pitch,
      yaw = restYaw + cue.yaw
    let glanceX = 0,
      glanceY = 0
    if (notice) {
      headWorld.copy(higher).applyMatrix4(o.matrixWorld)
      look.subVectors(eye, headWorld)
      const delta = Math.atan2(look.x, look.z) - yaw
      glanceX = Math.atan2(Math.sin(delta), Math.cos(delta))
      glanceY = Math.atan2(look.y, Math.hypot(look.x, look.z)) + pitch
      yaw += notice * clamp(glanceX, -0.105, 0.105)
      pitch -= notice * clamp(glanceY, -0.069, 0.069)
    }
    turnHead(pitch, yaw, restRoll + 0.05 * release, higher)
    for (const [i, arm] of arms.entries()) {
      const chain = limbs[i]
      const [palm, elbowPole, along] = rests[i]
      const shoulder = chain.start.clone().applyMatrix4(b[2])
      const elbow = chain.bend(shoulder, palm, elbowPole)
      chain.set(b, shoulder, elbow, palm)
      b[arm.id + 2].copy(frame(palm, along, above)).multiply(handBinds[i])
      b[arm.finger].copy(b[arm.id + 2])
    }
    look
      .copy(a.focusTarget(fruit))
      .applyMatrix4(inverse)
      .applyMatrix4(aim.copy(b[3]).multiply(face.frame).invert())
    const pupilX = clamp((1.5 * look.x) / Math.max(0.09, look.z), -0.94, 0.94)
    const pupilY = clamp(1.56 * (look.y / Math.max(0.09, look.z) + 0.17), -0.91, 0.91)
    a.fixation = cue.fix * (1 - notice)
    b[31].elements[7] = clamp(0.43 * lift + cue.breath, -1, 1)
    expression(
      b,
      face,
      blink(beat + 0.255, a.id),
      clamp(pupilX + clamp(glanceX, -0.44, 0.44) * notice, -1, 1),
      clamp(pupilY + clamp(glanceY, -0.29, 0.29) * notice, -1, 1),
      cue.brow,
      0.08 * release,
      cue.part,
      0.11 * release
    )
    b[11].setPosition(
      new Vector3()
        .setFromMatrixPosition(b[11])
        .addScaledVector(up.clone().transformDirection(b[3]), 0.006 * release)
    )
  }
  actor.update = pose
  supportedPose(w, actor, () => {})
  pose(actor, 0)
  return actor
}
