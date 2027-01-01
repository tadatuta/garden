import { casting } from './cast.js'
import { BufferAttribute, Matrix4, Sphere, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp, color, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { portraitBody, portraitRig } from './portraitBody.js'
import { portrait, skins } from './portrait.js'
import { blink, pivot, pulse } from './rig.js'
import { articulated, closeWrist } from './somaHand.js'
import { supportedPose } from './supportedPose.js'

export const bluePointerPeriod = 12.8
const period = bluePointerPeriod
const breathAt = 4.31
const scale = 1.81
const skin = 0x514238
const sourceSkin = color(skins[3])
const shadedSkin = color(skin)
const vector = (p) => new Vector3(...p)
const ease = (t) => pulse(t, 0.9, 2.13, 5.38, 8.14)

function frame(at, along, back) {
  const y = along.clone().normalize()
  const x = new Vector3().crossVectors(y, back).normalize()
  const z = new Vector3().crossVectors(x, y)
  return new Matrix4().makeBasis(x, y, z).setPosition(at)
}

function figure(source) {
  const g = portraitBody(source)
  const glaze = g.attributes.color
  for (let i = 0; i < glaze.count; i++) {
    glaze.setXYZ(
      i,
      (glaze.getX(i) * shadedSkin.r) / sourceSkin.r,
      (glaze.getY(i) * shadedSkin.g) / sourceSkin.g,
      (glaze.getZ(i) * shadedSkin.b) / sourceSkin.b
    )
  }
  return g
}

function pointingHand(m, source, arm, along, back) {
  const wrist = vector(arm.wrist)
  const bind = frame(wrist, along, back)
  // Atlas 199. The first two fingers point past the neighbour's cheek.
  // The thumb crosses the curled ring and little fingers.
  const hand = articulated({
    high: casting(m).hero && !m.world.cpu,
    origin: arm.wrist,
    along: along.toArray(),
    radial: new Vector3().crossVectors(along, back).toArray(),
    side: -arm.d,
    scale: 0.00091,
    tint: sourceSkin,
    pose: [
      [
        [15, 16],
        [9, 13],
        [10, 8],
      ],
      [-4, 2, 11, 5],
      [-3, 5, 11, 5],
      [-13, 68, 76, 40],
      [-18, 66, 77, 38],
    ],
  })
  // Repose the private donor in its original vertex order. Keep the
  // weights on both sides of the cuff and the continuous nail beds.
  const { nativeSkin } = source.actor.body
  const { joints, position, normal } = source.geometry.attributes
  closeWrist(hand, source.geometry, nativeSkin.wrists[1])
  let j = 0
  for (let i = nativeSkin.vertices; i < position.count; i++) {
    if (joints.getX(i) !== arm.id + 2) continue
    position.copyAt(i, hand.attributes.position, j)
    normal.copyAt(i, hand.attributes.normal, j++)
  }
  return bind.invert()
}

// Atlas 199/215. The nearer hand and the left profile clear the back
// edge; the lower body is hidden. A low kneel fits behind the crown.
export function bluePointer(w, o) {
  const a = o.actor
  const source = portraitRig(w, a, 3, false, 'kneel')
  const body = {
    ...source.actor.body,
    arms: source.actor.body.arms.map((arm) => ({ ...arm })),
  }
  const [brace, gesture] = body.arms
  const model = new Model(w, a.u, a.v, 'Тёмный профиль с указующим жестом у синего плода')
  portrait(model, body.face.origin, 3, [0, 0, 0], {
    size: 0.131,
    skin,
    wig: 0x272724,
  })
  const face = model.faces[0]
  face.breathPeriod = period
  face.breathAt = breathAt
  face.voice = ['sigh', 6.2, 0.061, period, 0.89]
  body.face = face

  const yaw = -0.93
  o.scale.setScalar(scale)
  o.rotation.set(0, yaw, 0, 'YXZ')
  o.position.set(-4.68, 5.64, 31.9)
  o.updateWorldMatrix(true, false)
  const inverse = o.matrixWorld.clone().invert()
  const local = (p) => vector(p).applyMatrix4(inverse)
  const direction = (p) => vector(p).transformDirection(inverse)
  const gestureAxis = direction([-0.59, 0.806, -0.022])
  const gestureBack = direction([0.23, 0.178, 0.957])
  const cuffAxis = vector(gesture.wrist).sub(vector(gesture.elbow)).normalize()
  const cuffBack = new Vector3(gesture.d, 0, -0.18).applyAxisAngle(cuffAxis, 0.23)
  const fingerBind = pointingHand(model, source, gesture, cuffAxis, cuffBack)
  for (const g of model.shapes)
    g.setAttribute('art', new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3))
  for (const [key, cached] of w.poses) if (cached === o) w.poses.set(key, o.clone(false))
  o.geometry = mergeGeometries([figure(source.geometry), model.mesh(w.flesh).geometry])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  o.boundingSphere = new Sphere(new Vector3(0, 0.65, 0), 1)
  o.name = model.name
  a.body = body
  a.pose = 'kneel'
  a.carrier = true
  if (a.collider === w.blocks?.length - 1) {
    w.blocks.pop()
    delete a.collider
  }

  const { b } = a
  const rest = local([-5.205, 7.125, 32.225])
  const lift = direction([-0.47, 0.87, 0.12]).multiplyScalar(0.074 / scale)
  const turn = direction([0, 0, 1])
  const elbowPole = direction([-0.025, -0.98, 1.045]).toArray()
  const bracePole = direction([0.18, -0.92, -0.55]).toArray()
  const braceAxis = direction([-0.42, -0.88, 0.23])
  const braceBack = direction([0.12, 0.19, -0.975])
  const palm = local([-5, 6.612, 31.45])
  const palmAxis = vector(brace.wrist).sub(vector(brace.elbow)).normalize()
  const palmBack = new Vector3(brace.d, 0, -0.18).applyAxisAngle(palmAxis, 0.23 * brace.d)
  b[brace.id + 2]
    .copy(frame(palm, braceAxis, braceBack))
    .multiply(frame(vector(brace.wrist), palmAxis, palmBack).invert())
  b[brace.finger].copy(b[brace.id + 2])

  const centre = [body.hips, body.pelvis, 0]
  const pelvis = vector(centre)
  const chestLean = new Matrix4().makeRotationAxis(turn, -0.27)
  chestLean.setPosition(pelvis.clone().sub(pelvis.clone().applyMatrix4(chestLean)))
  const headLean = new Matrix4().makeRotationAxis(turn, 0.22)
  const anchor = new Vector3()
  const [x, y, z] = face.origin
  const neck = [x, y - 0.115, z - 0.037]
  const lookFrom = new Vector3()
  const lookAt = new Vector3()
  const faceSpace = new Matrix4()
  const wrist = new Vector3()
  const axis = new Vector3()
  a.focusTarget = new Vector3(-7.27, 7.66, 31.75)
  a.study = (t) => {
    const beat = t % period
    const attention = pulse(beat, 0.54, 1.25, 5.44, 7.76)
    const exhale = pulse(beat, breathAt - 0.15, breathAt + 0.14, breathAt + 0.57, breathAt + 1.12)
    return {
      fix: 0.52 * attention,
      brow: 0.19 * attention - 0.11 * exhale,
      part: 0.16 * exhale,
      squint: 0.115 * attention,
      breath: -0.28 * exhale,
    }
  }

  a.update = (actor, t, eye) => {
    const beat = t % period
    const cue = actor.study(t)
    const raised = ease(beat)
    const follow = pulse(beat, 1.06, 2.08, 5.78, 8.26)
    const breath = Math.sin((4 * Math.PI * beat) / period + 0.46)
    const glance = t - (actor.noticedAt ?? -50)
    const eyesFirst = pulse(glance, 0.07, 0.27, 1.31, 2.05)
    const headLater = pulse(glance, 0.32, 0.71, 1.4, 2.18)
    let turnToEye = 0,
      liftToEye = 0
    if (eye && eyesFirst + headLater > 0) {
      lookFrom.fromArray(face.origin).applyMatrix4(o.matrixWorld)
      lookAt.subVectors(eye, lookFrom)
      const delta = Math.atan2(lookAt.x, lookAt.z) + 1.61
      turnToEye = clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -0.34, 0.34)
      liftToEye = clamp(Math.atan2(lookAt.y, Math.hypot(lookAt.x, lookAt.z)), -0.225, 0.225)
    }
    pivot(b[2], chestLean, centre, 0.014 * breath - 0.009 * follow, -0.031 * follow, 0.014 * follow)
    pivot(
      b[3],
      b[2],
      neck,
      -0.036 + 0.058 * follow - liftToEye * headLater,
      -0.695 - 0.127 * follow + turnToEye * headLater,
      -0.019 - 0.036 * follow
    )
    lookFrom.fromArray(neck).applyMatrix4(b[3])
    headLean.setPosition(0, 0, 0)
    headLean.setPosition(anchor.copy(lookFrom).sub(lookFrom.applyMatrix4(headLean)))
    b[3].premultiply(headLean)
    wrist.copy(rest).addScaledVector(lift, raised)
    axis.copy(gestureAxis).applyAxisAngle(turn, 0.118 * raised)
    b[gesture.id + 2].copy(frame(wrist, axis, gestureBack)).multiply(fingerBind)
    b[gesture.finger].copy(b[gesture.id + 2])
    plant(
      b,
      gesture.id,
      gesture.shoulder,
      gesture.elbow,
      gesture.wrist,
      b[2],
      b[gesture.id + 2],
      elbowPole
    )
    plant(b, brace.id, brace.shoulder, brace.elbow, brace.wrist, b[2], b[brace.id + 2], bracePole)

    actor.fixation = cue.fix * (1 - eyesFirst)
    lookAt
      .copy(actor.focusTarget)
      .applyMatrix4(inverse)
      .applyMatrix4(faceSpace.copy(b[3]).multiply(face.frame).invert())
    const depth = Math.max(0.08, lookAt.z)
    const lookX = clamp(2.9 * (lookAt.x / depth) * actor.fixation + 1.55 * turnToEye * eyesFirst, -1, 1)
    const lookY = clamp(2.4 * (lookAt.y / depth) * actor.fixation + 1.7 * liftToEye * eyesFirst, -1, 1)
    b[31].elements[7] = clamp(breath * 0.49 + cue.breath, -1, 1)
    expression(
      b,
      face,
      blink(beat + 0.083, actor.id),
      lookX,
      lookY,
      cue.brow,
      0,
      0.063 + cue.part,
      cue.squint
    )
  }
  supportedPose(w, a, () => {})
  a.update(a, 0)
  return a
}
